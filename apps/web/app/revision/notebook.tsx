import {useState} from "react";
import {topicMastery} from "../../../../packages/planner/src/mastery.ts";
import {historyOf,retry,type Card} from "../../lib/cards.ts";
import {api,type ReviewData} from "../../lib/api.ts";
import {label} from "../../lib/model.ts";

export function Notebook({data,update}:{data:ReviewData;update:(result:ReviewData)=>void}){
  const [selected,select]=useState("");
  const [reveal,setReveal]=useState(false);
  const [message,notify]=useState("");
  const [busy,setBusy]=useState(false);
  const [resolved,showResolved]=useState(false);
  const entries=data.cards.filter(c=>c.mistake);
  const outstanding=entries.filter(c=>!c.mistake?.resolved);
  const queue=entries.filter(c=>resolved||!c.mistake?.resolved);
  const active=entries.find(c=>c.id===selected);
  const rows=topicMastery(data.cards.map(c=>c.topic),data.cards.flatMap(historyOf));

  async function save(card:Card,notice:string){
    setBusy(true);
    try{
      update(await api.saveCard(card));
      notify(notice);
      select("");setReveal(false);
    }catch(e){notify((e as Error).message)}
    finally{setBusy(false)}
  }

  return <>
    <section className="library">
      <div className="row"><h3>Mistake notebook</h3><span>{outstanding.length} to retry</span></div>
      <p>Missed and partial answers land here. Quick retries leave your next review date and accuracy unchanged.</p>
      {message&&<p role="status">{message}</p>}
      <fieldset disabled={busy}>
        {entries.length>outstanding.length&&<label><input type="checkbox" checked={resolved}
          onChange={e=>showResolved(e.target.checked)}/> Show resolved mistakes</label>}
        {active&&<div className="retry">
          <small>Quick retry · {active.topic}</small>
          <h3>{active.question}</h3>
          {reveal?<><p>{active.answer||"Check your work against the original material."}</p>
            {active.mistake?.note&&<p>My note · {active.mistake.note}</p>}
            <div className="actions">
              <button onClick={()=>save(retry(active,true),"Resolved. Your scheduled review is unchanged.")}>I remembered</button>
              <button onClick={()=>save(retry(active,false),"Kept for another retry.")}>Try again later</button>
            </div>
          </>:<button onClick={()=>setReveal(true)}>Show solution</button>}
          <button onClick={()=>select("")}>Close retry</button>
        </div>}
        {!active&&queue.map(c=><div className="entry" key={c.id}>
          <small>{c.topic} · {label(c.mistake!.date)} · {c.mistake!.resolved?"Resolved":"Needs practice"}</small>
          <p>{c.question}</p>
          <button onClick={()=>{select(c.id);setReveal(false);notify("")}}>Retry card</button>
          <details>
            <summary>{c.mistake!.note?"View or edit note":"Add a note"}</summary>
            <form onSubmit={e=>{
              e.preventDefault();
              const note=String(new FormData(e.currentTarget).get("note")??"").trim();
              save({...c,mistake:{...c.mistake!,note}},"Note saved.");
            }}>
              <label>What went wrong?<textarea name="note" maxLength={2000} defaultValue={c.mistake!.note}
                placeholder="Write a correction or a reminder for next time."/></label>
              <button>Save note</button>
            </form>
          </details>
        </div>)}
      </fieldset>
    </section>
    <section className="library">
      <h3>Topic mastery</h3>
      <p>Accuracy counts fully recalled answers out of all scheduled attempts. A topic needs five attempts for a rating.</p>
      {rows.map(row=><div className="entry" key={row.topic}>
        <div className="row"><strong>{row.topic}</strong><span>{row.status}</span></div>
        <p>{row.correct} of {row.attempts} correct · {row.accuracy===null?"No attempts yet":row.accuracy+"% accuracy"}</p>
        <progress aria-label={row.topic+" accuracy"} max={100} value={row.accuracy??0}/>
      </div>)}
    </section>
  </>;
}
