import {shift, type Day} from "./model.ts";

export type Action =
  | {kind:"start"|"stuck"|"skip"}
  | {kind:"done"; actual?:number}
  | {kind:"partial"; minutes:number}
  | {kind:"move"; date:string}
  | {kind:"swap"; otherId:string};

export function apply(day:Day, id:string, event:Action):Day {
  const next=structuredClone(day);
  const list=next.sessions;
  const task=list.find(s=>s.id===id);
  if(!task || task.date!==day.date || !task.remaining) throw new Error("This session is no longer available.");
  const from=list.indexOf(task);
  if(event.kind==="start"){
    next.active=id;
    return next;
  }
  delete next.active;
  switch(event.kind){
    case "partial":
    case "done": {
      const n=event.kind==="partial" ? event.minutes : task.remaining;
      if(!Number.isInteger(n)||n<1||n>task.remaining||(event.kind==="partial"&&n===task.remaining))
        throw new Error("Enter fewer minutes than remain, or choose Done.");
      if(event.kind==="done" && event.actual!==undefined){
        const logged=task.minutes-task.remaining;
        if(!Number.isInteger(event.actual)||event.actual<=logged||event.actual>1440)
          throw new Error("Enter the total time including previous progress, up to 1440 minutes.");
        (next.samples??=[]).push({group:task.group??day.goal,planned:task.original??task.minutes,actual:event.actual});
        next.spent+=event.actual-logged;
      }else next.spent+=n;
      task.remaining-=n;
      if(!task.remaining){
        next.completed++;
        const today=next.history.find(h=>h.date===day.date);
        if(today) today.count++;
      }
      break;
    }
    case "stuck":
      task.stuck=true;
      task.reason="Try a smaller step before retrying";
      break;
    case "swap": {
      const to=list.findIndex(s=>s.id===event.otherId&&s.date===day.date&&s.remaining>0);
      if(to<0||from===to) throw new Error("Choose another task for today.");
      [list[from],list[to]]=[list[to]!,task];
      list[from]!.reason="You chose this task first";
      break;
    }
    case "skip":
    case "move": {
      const tomorrow=shift(day.date,1);
      const destination=event.kind==="move" ? event.date : tomorrow;
      if(!/^\d{4}-\d{2}-\d{2}$/.test(destination)||destination<tomorrow||destination>day.deadline)
        throw new Error("Choose a future date on or before the deadline.");
      const fits=(date:string)=>date>=(task.notBefore??"")&&list.filter(s=>s.date===date).reduce((n,s)=>n+s.remaining,0)+task.remaining<=(day.hours?.[date]??day.standard??day.budget);
      let date=destination;
      if(event.kind==="skip") while(date<=day.deadline&&!fits(date)) date=shift(date,1);
      if(date>day.deadline||!fits(date)) throw new Error("No room on that date. Choose a different day.");
      task.date=date;
      task.pinned=true;
      task.reason="Carried forward from "+day.date;
      break;
    }
  }
  next.forecast=list.filter(s=>s.remaining).map(s=>s.date).sort().at(-1)??day.date;
  return next;
}
