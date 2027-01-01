"use client";
import {useEffect, useState} from "react";
import {label,shift,type Day} from "../../lib/model.ts";

import {Week} from "./week.tsx";
import type {WeeklyMetrics} from "../../../../packages/planner/src/metrics.ts";
import Recovery from "./recovery.tsx";
import type {Choice} from "../../lib/recovery.ts";
import {api,base} from "../../lib/api.ts";
import Timer from "./timer.tsx";
import Controls from "./controls.tsx";
import {type Action} from "../../lib/actions.ts";
export default function Today(){
  const [day,setDay]=useState<Day|null>(null);
  const [week,setWeek]=useState<WeeklyMetrics>();
  const [reviewed,setReviewed]=useState(0);
  const [error,setError]=useState("");
  const [options,setOptions]=useState<Choice[]>([]);
  const [locked,lock]=useState(false);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    let live=true;
    api.today().then(data=>{
      if(live){setDay(data.day);setWeek(data.weekly);setReviewed(data.reviewed);setOptions(data.options??[])}
    }).catch(err=>{if(live)setError(err.message)});
    return ()=>{live=false};
  },[]);
  if(!day) return <main>{error?<p role="alert">{error} <a href="/today">Retry</a></p>:"Loading your plan…"}</main>;
  const [first,...rest]=day.sessions.filter(t=>t.date===day.date && t.remaining);
  async function send(event:Action){
    if(busy||!first||!day)return;
    setBusy(true);
    try{
      const {day:updated,reviewed,options,weekly}=await api.task(day,first.id,event,crypto.randomUUID());
      if(event.kind!=="start") sessionStorage.removeItem("focus-"+updated.date+first.id);
      setOptions(options??[]);
      setDay(updated);setWeek(weekly);
      setReviewed(reviewed);
      setError("");
    }catch(err){setError((err as Error).message)}
    finally{setBusy(false)}
  }
  const left=Math.max(0,day.budget-day.spent-reviewed);
  const revisionMinutes=Math.min(left,day.reserved);
  const tomorrow=day.sessions.find(t=>t.date===shift(day.date,1) && t.remaining);
  return <main>
    <header><b>Planly</b><nav><a aria-current="page" href="/today">Today</a><a href="/sheets">Sheets</a><a href="/revision">Revision</a></nav><small>{base?"Live":"Demo"}</small></header>
    <div className="heading"><h1>Today</h1><span>{label(day.date)} · {left} min left</span></div>
    <section className="hero">
      <small>{first ? "Focus first" : !day.budget?"Day off":revisionMinutes?"Study queue clear":"Day complete"}</small>
      <h2>{first?.title ?? (revisionMinutes?"Time for revision":"Nothing left for today")}</h2>
      {first && <><p>{first.remaining} min · {first.reason}</p></>}
      {first && day.active===first.id && <Timer key={first.id} minutes={first.remaining} storageKey={"focus-"+day.date+first.id}/>}
      {first && <fieldset disabled={busy||locked}><Controls key={first.id} day={day} first={first} rest={rest} send={send}/></fieldset>}
      {error && <p role="alert">{error}</p>}
      {!first && tomorrow && <p>Tomorrow · {tomorrow.title}</p>}
    </section>
    <section><h3>Up next</h3>
      {rest.map(t=><div key={t.id} className="row"><strong>{t.title}</strong><span>{t.remaining} min</span></div>)}
      <div className="row"><a href="/revision">Revision</a><span>{revisionMinutes} min reserved · {reviewed} min done{day.reserved>revisionMinutes&&" · "+(day.reserved-revisionMinutes)+" min still due"}</span></div>
    </section>
    <section><div className="row"><h3>{day.sessions.some(s=>s.id.startsWith("sheet:"))?"Study plan":day.goal}</h3><span>{day.completed} / {day.total} complete</span></div>
      <progress aria-label="Goal progress" value={day.completed} max={day.total}/>
      <p>{day.forecast ? "Expected finish "+label(day.forecast) : "Finish date unknown"} · Due {label(day.deadline)}</p>
    </section>
    <fieldset disabled={busy}>
      <Recovery day={day} reviewed={reviewed} options={options} lock={lock} save={data=>{
        setDay(data.day);setWeek(data.weekly);setReviewed(data.reviewed);setOptions(data.options??[]);setError("");
      }}/>
    </fieldset>
    {week&&<Week week={week}/>}
    <section><h3>Last 10 study days</h3><p>{day.history.filter(h=>h.count>0).length} active days · {day.history.at(-1)?.count} completed today</p><div className="strip">{day.history.map(h=><div key={h.date} aria-label={label(h.date)+" · "+h.count+" completed"} title={label(h.date)+" · "+h.count+" completed"}>
      <i className={h.count?"active":""}/>{h.date.slice(-2)}</div>)}</div></section>
  </main>;
}
