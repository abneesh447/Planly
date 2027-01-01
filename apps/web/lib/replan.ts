import {estimateMinutes} from "../../../packages/planner/src/estimate.ts";
import {redistribute} from "../../../packages/planner/src/redistribute.ts";
import {shift,type Day} from "./model.ts";

export function budget(day:Day,date:string){
  return day.hours?.[date]??day.standard??day.budget;
}

export function replan(input:Day,date:string,reviewed:number):Day{
  const day=structuredClone(input);
  day.standard??=day.budget;
  if(day.date!==date){
    day.spent=0;
    delete day.active;
    day.history=Array.from({length:10},(_,i)=>{
      const key=shift(date,i-9);
      return day.history.find(d=>d.date===key)??{date:key,count:0};
    });
    day.date=date;
  }
  day.budget=budget(day,date);
  const capacity:Record<string,number>={};
  const last=shift(day.deadline>date?day.deadline:date,14);
  for(let d=date;d<=last;d=shift(d,1)){
    capacity[d]=Math.max(0,budget(day,d)-(d===date?day.spent+reviewed+day.reserved:0));
  }
  for(const task of day.sessions){
    if(task.remaining!==task.minutes||task.id===day.active)continue;
    task.original??=task.minutes;
    task.remaining=task.minutes=estimateMinutes(task.original,task.group??day.goal,day.samples??[]);
  }
  const result=redistribute(day.sessions,capacity,day.deadline);
  for(const session of day.sessions){
    if(!session.remaining)continue;
    const placed=result.assigned.get(session.id)??"";
    if(placed!==session.date){
      session.pinned=false;
      if(!session.stuck)session.reason="Rescheduled around your available time";
      session.date=placed;
    }
  }
  if(!day.sessions.some(s=>s.id===day.active&&s.date===date&&s.remaining))delete day.active;
  day.forecast=day.sessions.some(s=>s.remaining)?result.finish:date;
  day.shortfall=result.shortfall;
  day.lateIds=result.lateIds;
  return day;
}
