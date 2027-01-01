import {topicMastery,type Attempt} from "./mastery.ts";
import {assertStudyDate} from "./utils/date.ts";

type TaskRef={sessionId:string; title:string};
export type MetricEvent={id:string;date:string} & (
  | (TaskRef & {kind:"plan"; minutes:number})
  | (TaskRef & {kind:"skip"|"defer"})
  | (TaskRef & {kind:"partial"; minutes:number})
  | (TaskRef & {kind:"done"; minutes:number|null; comparison?:{planned:number;actual:number}})
  | (Attempt & {kind:"review"})
  | {kind:"forecast";goalId:string;finish:string|null}
);

const dayMs=86400000;
function minutes(n:number){
  if(!Number.isSafeInteger(n)||n<0)throw new RangeError("Expected nonnegative whole minutes");
  return n;
}

export function forecastChange(before:string|null,after:string|null){
  if(before!==null)assertStudyDate(before);
  if(after!==null)assertStudyDate(after);
  return before===null||after===null?null:(Date.parse(after)-Date.parse(before))/dayMs;
}

export function compareEffort(samples:readonly {planned:number;actual:number}[]){
  let planned=0,actual=0,absoluteError=0;
  for(const sample of samples){
    planned+=minutes(sample.planned);
    actual+=minutes(sample.actual);
    absoluteError+=Math.abs(sample.actual-sample.planned);
  }
  return {samples:samples.length,planned,actual,difference:actual-planned,
    meanAbsoluteError:samples.length?absoluteError/samples.length:null};
}

/** Seven local study dates. Events with the same date retain input order. */
export function weeklyMetrics(start:string,events:readonly MetricEvent[]){
  assertStudyDate(start);
  const days=Array.from({length:7},(_,i)=>({
    date:new Date(Date.parse(start)+i*dayMs).toISOString().slice(0,10),
    plannedMinutes:0,loggedMinutes:0,completed:0,skips:0,reviews:0
  }));
  const dates=new Map(days.map(day=>[day.date,day]));
  const ids=new Set<string>();
  const planned=new Map<string,TaskRef>();
  const completed=new Set<string>();
  const deferred=new Set<string>();
  const skipped=new Map<string,TaskRef & {count:number}>();
  const attempts:Attempt[]=[];
  const comparisons:{planned:number;actual:number}[]=[];
  const forecasts=new Map<string,{goalId:string;first:string|null;latest:string|null;observations:number}>();
  let unmeasured=0;
  for(const event of [...events].sort((a,b)=>a.date.localeCompare(b.date))){
    assertStudyDate(event.date);
    const day=dates.get(event.date);
    if(!day||ids.has(event.id))continue;
    if(!event.id)throw new Error("Missing event ID");
    ids.add(event.id);
    if(event.kind==="review"){
      day.reviews++;
      attempts.push(event);
      continue;
    }
    if(event.kind==="forecast"){
      if(event.finish!==null)assertStudyDate(event.finish);
      const item=forecasts.get(event.goalId)??{goalId:event.goalId,first:event.finish,latest:null,observations:0};
      item.latest=event.finish;
      item.observations++;
      forecasts.set(event.goalId,item);
      continue;
    }
    const {sessionId,title}=event;
    if(!sessionId)throw new Error("Missing session ID");
    if(completed.has(sessionId))continue;
    switch(event.kind){
      case "plan":
        // A session moved to another day is the same commitment.
        if(!planned.has(sessionId)){
          planned.set(sessionId,{sessionId,title});
          day.plannedMinutes+=minutes(event.minutes);
        }
        break;
      case "partial":
        day.loggedMinutes+=minutes(event.minutes);
        break;
      case "done":
        completed.add(sessionId);
        day.completed++;
        if(event.minutes===null)unmeasured++;
        else day.loggedMinutes+=minutes(event.minutes);
        if(event.comparison)comparisons.push(event.comparison);
        break;
      case "skip":{
        const item=skipped.get(sessionId)??{sessionId,title,count:0};
        item.count++;
        skipped.set(sessionId,item);
        day.skips++;
        break;
      }
      case "defer":deferred.add(sessionId);break;
    }
  }
  const active=days.filter(d=>d.completed||d.loggedMinutes||d.reviews);
  const tasks=[...planned.values()];
  const finished=tasks.filter(t=>completed.has(t.sessionId)).length;
  const skipCounts=[...skipped.values()].sort((a,b)=>b.count-a.count||a.sessionId.localeCompare(b.sessionId));
  return {
    start,end:days[6]!.date,days,studyDates:active.map(d=>d.date),
    plannedMinutes:days.reduce((sum,d)=>sum+d.plannedMinutes,0),
    loggedMinutes:days.reduce((sum,d)=>sum+d.loggedMinutes,0),
    unmeasured,planned:tasks.length,completed:completed.size,completedPlanned:finished,
    completionPercent:tasks.length?Math.round(100*finished/tasks.length):null,
    completionsPerActiveDay:active.length?completed.size/active.length:null,
    carryover:tasks.filter(t=>!completed.has(t.sessionId)&&!deferred.has(t.sessionId)),
    deferred:tasks.filter(t=>deferred.has(t.sessionId)&&!completed.has(t.sessionId)),
    skips:skipCounts.reduce((sum,s)=>sum+s.count,0),skipCounts,
    effort:compareEffort(comparisons),
    topics:topicMastery([],attempts),
    forecasts:[...forecasts.values()].map(f=>({...f,
      changeDays:f.observations>1?forecastChange(f.first,f.latest):null}))
  };
}
export type WeeklyMetrics=ReturnType<typeof weeklyMetrics>;
