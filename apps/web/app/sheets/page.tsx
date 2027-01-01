"use client";
import {useEffect,useState} from "react";
import {api,base,type ReviewData} from "../../lib/api.ts";
import {sheetCards,normalize} from "../../lib/sheets.ts";
import {Editor} from "./editor.tsx";

export default function Sheets(){
  const [data,setData]=useState<ReviewData>();
  const [selected,select]=useState("");
  const [editor,edit]=useState<string|null>(null);
  const [topic,setTopic]=useState("");
  const [difficulty,setDifficulty]=useState("");
  const [status,setStatus]=useState("");
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    let live=true;
    api.reviews().then(result=>{
      if(!live)return;
      setData(result);
      const previous=sessionStorage.getItem("planly-selected-sheet");
      select(result.cards.find(c=>c.sheet&&c.source===previous)?.source??result.cards.find(c=>c.sheet)?.source??"");
    }).catch(err=>{if(live)setError(err.message)});
    return ()=>{live=false};
  },[]);
  function choose(name:string){
    sessionStorage.setItem("planly-selected-sheet",name);
    select(name);setTopic("");setDifficulty("");setStatus("");setNotice("");setError("");
  }
  async function complete(id:string,plan=false){
    setBusy(true);setError("");setNotice("");
    try{
      setData(plan?await api.planItem(id):await api.completeItem(id));
      setNotice(plan?"Added to your study plan. Open Today to see the schedule.":"Completed. This item is now available for revision.");
    }catch(e){setError((e as Error).message)}
    finally{setBusy(false)}
  }
  const cards=data?.cards??[];
  const names=[...new Set(cards.filter(c=>c.sheet).map(c=>c.source!))];
  const items=sheetCards(cards,selected);
  const completed=items.filter(c=>c.sheet?.completed);
  const topics=[...new Set(items.map(c=>c.topic))].sort();
  const filtered=items.filter(c=>(!topic||topic===c.topic)&&(!difficulty||difficulty===c.difficulty)
    &&(!status||(status==="Completed")===c.sheet!.completed));
  const eligible=filtered.filter(c=>c.sheet!.completed&&c.studied!==false);
  const params=new URLSearchParams({sheet:selected,topic,difficulty});
  return <main>
    <header><b>Planly</b><nav><a href="/today">Today</a><a aria-current="page" href="/sheets">Sheets</a><a href="/revision">Revision</a></nav><small>{base?"Live":"Demo"}</small></header>
    <div className="heading"><h1>My sheets</h1>
      {data&&editor===null&&<button onClick={()=>{edit("");setNotice("");setError("")}}>+ Add sheet</button>}
    </div>
    {error&&<p role="alert">{error}</p>}
    {notice&&<p role="status">{notice}</p>}
    {!data&&!error&&<p>Loading sheets…</p>}
    {data&&editor!==null&&<Editor initial={editor} cards={cards} date={data.date} close={()=>edit(null)}
      save={async sheet=>{
        const result=await api.importSheet(sheet);
        setData(result);
        choose(result.cards.find(c=>c.sheet&&normalize(c.source!)===normalize(sheet.name))?.source??sheet.name);
        edit(null);setNotice("Sheet saved.");
      }}/>}
    {data&&editor===null&&!items.length&&<section className="hero">
      <small>Your own material</small>
      <h2>What are you working on?</h2>
      <p>Collect vocabulary, textbook exercises, music practice or project tasks. Add rows yourself, upload a CSV or TSV, or paste cells from a spreadsheet.</p>
      <div className="actions"><button onClick={()=>edit("")}>Create your first sheet</button></div>
    </section>}
    {data&&editor===null&&items.length>0&&<fieldset disabled={busy}>
      <section className="library">
        <label>Choose sheet<select value={selected} onChange={e=>choose(e.target.value)}>
          {names.map(n=><option key={n}>{n}</option>)}
        </select></label>
        <p>{completed.length} of {items.length} completed</p>
        <progress aria-label="Sheet completion" value={completed.length} max={items.length}/>
        <div className="columns">
          <label>Topic<select value={topic} onChange={e=>setTopic(e.target.value)}><option value="">All topics</option>{topics.map(t=><option key={t}>{t}</option>)}</select></label>
          <label>Difficulty<select value={difficulty} onChange={e=>setDifficulty(e.target.value)}><option value="">All levels</option><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
          <label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All items</option><option>Completed</option><option>Pending</option></select></label>
        </div>
        <div className="actions">
          <button className="plain" onClick={()=>{edit(selected);setNotice("")}}>Add rows or reimport</button>
          {!!eligible.length&&<a href={"/revision?"+params}>Revise completed items ({eligible.length}) →</a>}
        </div>
        <p>{filtered.length} matching · Only completed, unpaused items enter revision.</p>
      </section>
      <section className="library">
        <h3>Sheet items</h3>
        {!filtered.length&&<p>No matches. Try a different filter.</p>}
        {filtered.map(c=><div key={c.id} className="entry">
          <small>{c.topic} · {c.difficulty} · {c.minutes} min</small>
          <div><strong>{c.question}</strong></div>
          {c.answer&&<details><summary>Answer or notes</summary><p>{c.answer}</p></details>}
          {c.sheet!.completed?<p>{c.studied===false?"Completed · paused":"✓ Completed"}</p>:
            <div className="actions">
              <button onClick={()=>complete(c.id)}>Mark completed</button>
              {c.sheet?.planned?<a href="/today">View plan →</a>:
                <button className="plain" onClick={()=>complete(c.id,true)}>Add to plan</button>}
            </div>}
        </div>)}
      </section>
    </fieldset>}
    {!base&&<p>Demo sheets are saved in this browser on this device.</p>}
  </main>;
}
