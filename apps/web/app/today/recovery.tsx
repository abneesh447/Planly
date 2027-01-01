import {useState} from "react";
import {api,type TodayData} from "../../lib/api.ts";
import {label,shift,type Day} from "../../lib/model.ts";
import {budget} from "../../lib/replan.ts";
import type {Change,Choice,Preview} from "../../lib/recovery.ts";

function Forecast({day,heading}:{day:Day;heading:string}){
  return <div>
    <strong>{heading}</strong>
    <p>Finish · {day.forecast?label(day.forecast):"Unknown"}</p>
    <p>Due · {label(day.deadline)}</p>
    <p>{day.shortfall??0} min short · {day.completed}/{day.total} done</p>
  </div>;
}

export default function Recovery({day,options,save,lock}:{
  day:Day;options:Choice[];save:(data:TodayData)=>void;lock:(value:boolean)=>void
}){
  const [date,setDate]=useState(day.date);
  const [minutes,setMinutes]=useState(String(day.budget));
  const [proposal,setProposal]=useState<Preview|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const last=shift(day.deadline>day.date?day.deadline:day.date,14);
  async function compare(change:Change){
    setBusy(true);lock(true);setError("");setNotice("");
    try{setProposal(await api.preview(day,change))}
    catch(e){setError((e as Error).message);lock(false)}
    finally{setBusy(false)}
  }
  function cancel(){setProposal(null);lock(false);setError("")}
  async function confirm(){
    if(!proposal||busy)return;
    setBusy(true);
    try{
      const data=await api.confirm(proposal,crypto.randomUUID());
      save(data);
      setMinutes(String(budget(data.day,date)));
      cancel();
      setNotice("Plan updated.");
    }catch(e){setError((e as Error).message)}
    finally{setBusy(false)}
  }
  const dates=[...new Set(day.sessions.filter(t=>t.remaining).map(t=>t.date))].sort();
  return <section aria-label="Schedule">
    <div className="row"><h3>Schedule</h3><span>{day.shortfall?day.shortfall+" min short":"On track"}</span></div>
    {dates.map(d=><div className="row" key={d}>
      <strong>{d?label(d):"Unscheduled"}</strong>
      <span>{day.sessions.filter(t=>t.remaining&&t.date===d).reduce((n,t)=>n+t.remaining,0)} min{d>day.deadline?" · after deadline":""}</span>
    </div>)}
    {!!day.deferred?.length&&<p>Deferred · {day.deferred.map(t=>t.title).join(", ")}</p>}
    {notice&&<p role="status">{notice}</p>}
    {error&&<p role="alert">{error}</p>}
    <fieldset disabled={busy}>
      {!proposal?<>{!!day.shortfall&&<>
        <p>{options.length?"Preview a recovery option.":"No automatic fix fits. Try changing availability."}</p>
        <div className="actions">{options.map(o=><button key={o.title} onClick={()=>compare(o.change)}>{o.title}</button>)}</div>
      </>}
      <details><summary>Change hours or mark leave</summary>
        <form className="actions" onSubmit={e=>{e.preventDefault();compare({kind:"hours",date,minutes:Number(minutes)})}}>
          <label>Study date <input type="date" required value={date} min={day.date} max={last}
            onChange={e=>{setDate(e.target.value);setMinutes(String(budget(day,e.target.value)))}}/></label>
          <label>Available minutes <input type="number" required min={0} max={1440} value={minutes} onChange={e=>setMinutes(e.target.value)}/></label>
          <button>Preview change</button>
          <button type="button" onClick={()=>compare({kind:"hours",date,minutes:0})}>Preview day off</button>
        </form>
      </details></>:<>
        <h3 className="preview">Review changes</h3>
        <div className="comparison"><Forecast day={day} heading="Before"/><Forecast day={proposal.after} heading="After"/></div>
        {Object.entries(proposal.after.hours??{}).filter(([d,m])=>budget(day,d)!==m).map(([d,m])=>
          <p key={d}>{label(d)} · {budget(day,d)} min → {m?m+" min":"Day off"}</p>)}
        {day.sessions.filter(t=>t.remaining).map(t=>{
          const after=proposal.after.sessions.find(other=>other.id===t.id);
          if(after?.date===t.date)return null;
          return <p key={t.id}>{t.title} · {t.date?label(t.date):"Unscheduled"} → {after?(after.date?label(after.date):"Unscheduled"):"Deferred"}</p>
        })}
        <div className="actions"><button onClick={confirm}>Confirm changes</button><button onClick={cancel}>Cancel</button></div>
      </>}
    </fieldset>
  </section>;
}
