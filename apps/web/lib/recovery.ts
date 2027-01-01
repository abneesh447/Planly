import {label,shift,type Day} from "./model.ts";
import {budget,replan} from "./replan.ts";
import {assertStudyDate} from "../../../packages/planner/src/utils/date.ts";

export type Change =
  | {kind:"hours";date:string;minutes:number}
  | {kind:"break";days:number}
  | {kind:"pause";ids:string[];days:number}
  | {kind:"deadline";deadline:string}
  | {kind:"extend";deadline:string}
  | {kind:"reduce";ids:string[]};

export type Choice={change:Change;title:string};
export type Preview={before:Day;after:Day;options:Choice[];impact?:ReturnType<typeof comparePlans>;token?:string};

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
    case "break":
    case "pause":{
      if(!Number.isInteger(change.days)||change.days<1||change.days>14)
        throw new Error("Choose a break between 1 and 14 days.");
      if(change.kind==="break"){
        copy.standard??=copy.budget;
        copy.hours={...day.hours};
        for(let i=0;i<change.days;i++){
          copy.hours[shift(day.date,i)]=i===0?day.spent+reviewed:0;
        }
      }else{
        const ids=new Set(change.ids);
        const matches=copy.sessions.filter(t=>ids.has(t.id)&&t.remaining);
        if(!matches.length||matches.length!==ids.size)throw new Error("Choose pending tasks to pause.");
        const resume=shift(day.date,change.days);
        for(const task of matches){
          if(!task.notBefore||task.notBefore<resume)task.notBefore=resume;
        }
      }
      break;
    }
    case "deadline":
      assertStudyDate(change.deadline);
      if(change.deadline<day.date||change.deadline>shift(day.date,365))
        throw new Error("Choose a deadline from today through the next 365 days.");
      copy.deadline=change.deadline;
      break;
    case "extend":
      assertStudyDate(change.deadline);
      if(change.deadline<=day.deadline||change.deadline!==day.forecast)
        throw new Error("The proposed finish has changed.");
      copy.deadline=change.deadline;
      break;
    case "reduce":{
      const ids=new Set(change.ids);
      const lateIds=new Set(day.lateIds);
      const removed=copy.sessions.filter(s=>ids.has(s.id));
      if(!removed.length||removed.length!==change.ids.length||
        removed.some(s=>!lateIds.has(s.id)||s.remaining!==s.minutes||s.id===day.active))
        throw new Error("Only untouched late sessions can be deferred.");
      copy.deferred=[...copy.deferred??[],...removed];
      copy.sessions=copy.sessions.filter(s=>!ids.has(s.id));
      copy.total-=removed.length;
      break;
    }
    default:throw new Error("Unknown plan change.");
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
    if(extra===1)break;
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
  const lateIds=new Set(day.lateIds);
  const late=day.sessions.filter(s=>lateIds.has(s.id));
  if(late.length&&late.every(s=>s.minutes===s.remaining&&s.id!==day.active)){
    const change:Change={kind:"reduce",ids:late.map(s=>s.id)};
    if(solves(change))options.push({title:"Defer "+late.length+" unstarted "+(late.length===1?"task":"tasks"),change});
  }
  return options;
}

export function preview(before:Day,reviewed:number,change:Change){
  const after=changePlan(before,reviewed,change);
  return {before,after,options:recovery(after,reviewed),impact:comparePlans(before,after)};
}

/** Describe only the effects of the proposed change. No storage or clock reads. */
export function comparePlans(before:Day,after:Day){
  const tasks=new Map(after.sessions.map(t=>[t.id,t]));
  const changes=before.sessions.flatMap(t=>{
    const next=tasks.get(t.id);
    if(!t.remaining||(next&&t.date===next.date&&t.notBefore===next.notBefore))return [];
    return [{id:t.id,title:t.title,minutes:t.remaining,from:t.date,to:next?.date??null,resume:next?.notBefore}];
  });
  const dates=new Set([...Object.keys(before.hours??{}),...Object.keys(after.hours??{})]);
  const capacity=[...dates].sort().map(date=>({date,from:budget(before,date),to:budget(after,date)}))
    .filter(d=>d.from!==d.to);
  const forecastDays=before.forecast&&after.forecast?
    (Date.parse(after.forecast)-Date.parse(before.forecast))/86400000:null;
  return {changes,capacity,forecastDays,deadlineBefore:before.deadline,deadlineAfter:after.deadline,
    availableDelta:capacity.reduce((n,d)=>n+d.to-d.from,0),
    movedMinutes:changes.reduce((n,t)=>n+(t.to&&t.to!==t.from?t.minutes:0),0),
    missingMinutes:after.shortfall??0};
}
