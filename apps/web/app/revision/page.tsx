"use client";
import {useEffect,useState} from "react";
import {label} from "../../lib/model.ts";
import {Notebook} from "./notebook.tsx";
import {Library} from "./library.tsx";
import {matches,nextPractice,type Rule,dueCards,type Rating,type Card} from "../../lib/cards.ts";

import {api,base,type ReviewData} from "../../lib/api.ts";
export default function Revision(){
  const [cards,setCards]=useState<Card[]|null>(null);
  const [rule,setRule]=useState<Rule>();
  function update(data:ReviewData){
    setCards(data.cards);setDate(data.date);setRule(data.rule);
    setOpen(false);setMessage("");setError("");
  }
  const [scope,setScope]=useState<URLSearchParams>();
  const [date,setDate]=useState("");
  const [open,setOpen]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    setScope(new URLSearchParams(window.location.search));
    let live=true;
    api.reviews().then(data=>{
      if(live)update(data)
    }).catch(err=>{if(live)setError(err.message)});
    return ()=>{live=false};
  },[]);
  if(!cards)return <main>{error?<p role="alert">{error} <a href="/revision">Retry</a></p>:"Loading revision…"}</main>;
  const sheet=scope?.get("sheet");
  const pool=sheet?cards.filter(c=>c.sheet?.completed&&c.source===sheet&&
    (!scope?.get("topic")||scope.get("topic")===c.topic)&&
    (!scope?.get("difficulty")||scope.get("difficulty")===c.difficulty)):cards;
  const selection=new Set(pool);
  const due=dueCards(cards,date,rule).filter(c=>selection.has(c));
  const current=due[0];
  async function rate(rating:Rating){
    if(!open||!current||busy||!cards)return;
    setBusy(true);
    try{
      const reviewed=await api.attempt(current,date,rating,crypto.randomUUID());
      setCards(cards.map(c=>c.id===current.id?reviewed:c));
      setOpen(false);
      setError("");
      const eligible=rule?nextPractice(rule,reviewed.due):reviewed.due;
      setMessage("Next review for "+current.topic+" · eligible "+label(eligible));
    }catch(err){setError((err as Error).message)}
    finally{setBusy(false)}
  }
  return <main>
    <header><b>Planly</b><nav><a href="/today">Today</a><a href="/sheets">Sheets</a><a aria-current="page" href="/revision">Revision</a></nav><small>{base?"Live":"Demo"}</small></header>
    <div className="heading"><h1>Revision</h1><span>{label(date)} · {due.length} due</span></div>
    {sheet&&<p>Worksheet · {sheet} · {pool.length} completed · <a href="/revision">Clear filter</a></p>}
    {rule&&<p>{rule.topic||"All topics"} · {rule.source||"All sources"} · {rule.difficulty||"All levels"} · Up to {rule.limit} {rule.every===1?"daily":rule.every===2?"every other day":"weekly"}</p>}
    {error&&<p role="alert">{error}</p>}
    {message&&<p role="status">{message}</p>}
    {current?<section className="hero">
      <small>{current.topic} · {current.minutes} min</small>
      <h2>{current.question}</h2>
      {!open?<div className="actions"><button onClick={()=>setOpen(true)}>Reveal answer</button></div>:<>
        <p>{current.answer||"Check your work against the source material, then rate your recall."}</p>
        <div className="actions">
          <button disabled={busy} onClick={()=>rate("got")}>Got it</button>
          <button disabled={busy} onClick={()=>rate("partial")}>Partially</button>
          <button disabled={busy} onClick={()=>rate("missed")}>Missed it</button>
        </div>
      </>}
    </section>:<section><h3>{!pool.some(c=>matches(c,rule))?"No studied cards match":rule&&nextPractice(rule,date)!==date?"Next practice · "+label(nextPractice(rule,date)):"All caught up"}</h3>{sheet&&<p>Only due items in your saved practice schedule appear here. <a href="/sheets">Back to sheets</a></p>}<p><a href="/today">Back to Today</a></p></section>}
    <fieldset disabled={busy}><Library data={{date,cards,rule}} update={update}/><Notebook data={{date,cards,rule}} update={update}/></fieldset>
  </main>;
}
