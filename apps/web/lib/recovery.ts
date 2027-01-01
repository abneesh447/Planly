import {label,shift,type Day} from "./model.ts";
import {budget,replan} from "./replan.ts";
import {assertStudyDate} from "../../../packages/planner/src/utils/date.ts";

export type Change =
  | {kind:"hours";date:string;minutes:number}
  | {kind:"extend";deadline:string}
  | {kind:"reduce";ids:string[]};

export type Choice={change:Change;title:string};
export type Preview={before:Day;after:Day;options:Choice[];token?:string};

export function changePlan(day:Day,reviewed:number,change:Change){
  const copy=structuredClone(day);
  switch(change.kind){
    case "hours":{
      assertStudyDate(change.date);
      if(change.date<day.date||change.date>shift(day.deadline>day.date?day.deadline:day.date,14)
        ||!Number.isSafeInteger(change.minutes)||change.minutes<0||change.minutes>1440)
        throw new Error("Choose a valid date and 0–1440 minutes.");
      if(change.date===day.date&&change.minutes<day.spent+reviewed)
        throw new Error("This is less than the time already logged today.");
      copy.standard??=copy.budget;
      copy.hours={...day.hours,[change.date]:change.minutes};
      break;
    }
    case "extend":
      assertStudyDate(change.deadline);
      if(change.deadline<=day.deadline||change.deadline!==day.forecast)
        throw new Error("The proposed finish has changed.");
      copy.deadline=change.deadline;
      break;
    case "reduce":{
      const removed=copy.sessions.filter(s=>change.ids.includes(s.id));
      if(!removed.length||removed.length!==change.ids.length||
        removed.some(s=>!day.lateIds?.includes(s.id)||s.remaining!==s.minutes||s.id===day.active))
        throw new Error("Only untouched late sessions can be deferred.");
      copy.deferred=[...copy.deferred??[],...removed];
      copy.sessions=copy.sessions.filter(s=>!change.ids.includes(s.id));
      copy.total-=removed.length;
      break;
    }
  }
  return replan(copy,day.date,reviewed);
}

/** Only return choices that remove the full shortfall in a fresh simulation. */
export function recovery(day:Day,reviewed:number):Choice[]{
  if(!day.shortfall)return [];
  const options:Choice[]=[];
  const solves=(change:Change)=>changePlan(day,reviewed,change).shortfall===0;
  let best:Choice|undefined;
  let extra=Infinity;
  for(let date=day.date;date<=day.deadline;date=shift(date,1)){
    const current=budget(day,date);
    if(!current)continue; // Never suggest time on leave.
    const hours=(minutes:number):Change=>({kind:"hours",date,minutes});
    let low=current+1,high=Math.min(1440,current+day.shortfall);
    if(low>high||!solves(hours(high)))continue;
    while(low<high){
      const mid=Math.floor((low+high)/2);
      if(solves(hours(mid)))high=mid;
      else low=mid+1;
    }
    if(low-current<extra&&solves(hours(low))){
      extra=low-current;
      best={title:"Add "+extra+" min on "+label(date),change:hours(low)};
    }
  }
  if(best)options.push(best);
  if(day.forecast&&day.forecast>day.deadline){
    const change:Change={kind:"extend",deadline:day.forecast};
    if(solves(change))options.push({title:"Extend deadline to "+label(day.forecast),change});
  }
  const late=day.sessions.filter(s=>day.lateIds?.includes(s.id));
  if(late.length&&late.every(s=>s.minutes===s.remaining&&s.id!==day.active)){
    const change:Change={kind:"reduce",ids:late.map(s=>s.id)};
    if(solves(change))options.push({title:"Defer "+late.length+" unstarted "+(late.length===1?"task":"tasks"),change});
  }
  return options;
}

export function preview(before:Day,reviewed:number,change:Change):Preview{
  const after=changePlan(before,reviewed,change);
  return {before,after,options:recovery(after,reviewed)};
}
