import {weeklyMetrics,type MetricEvent} from "../../../packages/planner/src/metrics.ts";
import {historyOf,type Card} from "./cards.ts";
import {shift,type Day} from "./model.ts";
import type {Action} from "./actions.ts";

/** The local demo has one goal. The server should supply its own stable goal IDs. */
export function track(day:Day,previous?:Day,action?:{id:string;event:Action;eventId:string}):Day{
  const date=day.date;
  const events:MetricEvent[]=previous?.date===date?[...previous.metrics??[]]:[];
  const ref=(session:{id:string;title:string})=>({sessionId:session.id,title:session.title});
  const planned=new Set(events.flatMap(e=>e.kind==="plan"?[e.sessionId]:[]));
  for(const s of day.sessions){
    if(s.date===date&&s.remaining&&!planned.has(s.id)){
      events.push({id:JSON.stringify(["plan",date,s.id]),date,kind:"plan",...ref(s),minutes:s.remaining});
    }
  }
  const last=events.findLast(e=>e.kind==="forecast");
  if(!last||last.kind!=="forecast"||last.finish!==day.forecast){
    events.push({id:"forecast:"+date+":"+events.length,date,kind:"forecast",goalId:"demo",finish:day.forecast});
  }
  const deferred=new Set(previous?.deferred?.map(t=>t.id));
  for(const s of day.deferred??[]){
    if(!deferred.has(s.id)){
      events.push({id:JSON.stringify(["defer",date,s.id]),date,kind:"defer",...ref(s)});
    }
  }
  if(action&&previous){
    const {event,eventId,id}=action;
    const session=previous.sessions.find(s=>s.id===id)!;
    const base={date,id:eventId,...ref(session)};
    if(event.kind==="skip")events.push({...base,kind:"skip"});
    if(event.kind==="partial")events.push({...base,kind:"partial",minutes:event.minutes});
    if(event.kind==="done"){
      // The form asks for the total including partial minutes logged on earlier days.
      const prior=session.minutes-session.remaining;
      events.push(event.actual===undefined?{...base,kind:"done",minutes:null}:
        {...base,kind:"done",minutes:event.actual-prior,comparison:{planned:session.minutes,actual:event.actual}});
    }
  }
  return {...day,metrics:events};
}

export function report(date:string,cards:Card[],read:(key:string)=>string|null){
  const start=shift(date,-6);
  const events:MetricEvent[]=[];
  for(let i=0;i<7;i++){
    const raw=read("planly-demo-"+shift(start,i));
    if(raw)events.push(...(JSON.parse(raw) as Day).metrics??[]);
  }
  for(const card of cards){
    for(const attempt of historyOf(card)){
      events.push({...attempt,kind:"review",id:JSON.stringify(["review",card.id,attempt.date])});
    }
  }
  return weeklyMetrics(start,events);
}
