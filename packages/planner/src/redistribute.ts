import {assertStudyDate} from "./utils/date.ts";

type Job = {id:string; date:string; remaining:number; pinned?:boolean};

/** Reflow already-expanded, independent sessions against net minutes. */
export function redistribute(jobs:readonly Job[],capacity:Record<string,number>,deadline:string){
  assertStudyDate(deadline);
  const days=Object.keys(capacity).sort().map(date=>{
    assertStudyDate(date);
    const minutes=capacity[date]!;
    if(!Number.isInteger(minutes)||minutes<0||minutes>1440) throw new Error("Invalid daily budget");
    return {date,minutes,used:0};
  });
  const assigned=new Map<string,string>();
  const pending:Job[]=[];
  function book(job:Job,day:typeof days[number]){
    assigned.set(job.id,day.date);
    day.used+=job.remaining;
  }
  const work=jobs.filter(j=>j.remaining>0);
  if(new Set(work.map(j=>j.id)).size!==work.length)throw new Error("Duplicate session");
  // Manual dates have first claim. Preserve other valid dates where possible.
  for(const job of work.slice().sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned))){
    const day=days.find(d=>d.date===job.date && d.date<=deadline);
    if(day && day.minutes-day.used>=job.remaining)book(job,day);
    else pending.push(job);
  }
  for(const job of pending.sort((a,b)=>b.remaining-a.remaining)){
    const fits=days.filter(d=>d.minutes-d.used>=job.remaining);
    const timely=fits.filter(d=>d.date<=deadline);
    const best=timely.sort((a,b)=>a.used/a.minutes-b.used/b.minutes)[0]??fits[0];
    if(best)book(job,best);
  }
  const late=work.filter(j=>(assigned.get(j.id)??"~")>deadline);
  return {assigned,days,lateIds:late.map(j=>j.id),
    shortfall:late.reduce((n,j)=>n+j.remaining,0),
    finish:assigned.size===work.length?[...assigned.values()].sort().at(-1)??null:null};
}
