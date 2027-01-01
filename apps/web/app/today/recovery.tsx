import {useState} from "react";
import {api,type TodayData} from "../../lib/api.ts";
import {label,shift,type Day} from "../../lib/model.ts";
import {budget} from "../../lib/replan.ts";
import {parseRequest} from "../../lib/requests.ts";
import {comparePlans,type Change,type Choice,type Preview} from "../../lib/recovery.ts";

function Forecast({day,heading}:{day:Day;heading:string}){
  return <div>
    <strong>{heading}</strong>
    <p>Finish · {day.forecast?label(day.forecast):"Unknown"}</p>
    <p>Due · {label(day.deadline)}</p>
    <p>{day.shortfall??0} min short · {day.completed}/{day.total} done</p>
  </div>;
}

export default function Recovery({day,options,save,lock,reviewed}:{
  day:Day;reviewed:number;options:Choice[];save:(data:TodayData)=>void;lock:(value:boolean)=>void
}){
  const [date,setDate]=useState(day.date);
  const [minutes,setMinutes]=useState(String(day.budget));
  const [request,setRequest]=useState("");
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
      cancel();setRequest("");
      setNotice("Plan updated.");
    }catch(e){setError((e as Error).message)}
    finally{setBusy(false)}
  }
  const impact=proposal&&(proposal.impact??comparePlans(proposal.before,proposal.after));
  function simulate(){
    setNotice("");
    try{void compare(parseRequest(request,day,reviewed))}
    catch(e){setError((e as Error).message)}
  }
  const totals=new Map<string,number>();
  for(const task of day.sessions){
    if(task.remaining)totals.set(task.date,(totals.get(task.date)??0)+task.remaining);
  }
  const dates=[...totals.keys()].sort();
  return <section aria-label="Schedule">
    <div className="row"><h3>Schedule</h3><span>{day.shortfall?day.shortfall+" min short":"On track"}</span></div>
    {dates.map(d=><div className="row" key={d}>
      <strong>{d?label(d):"Unscheduled"}</strong>
      <span>{totals.get(d)} min{d>day.deadline?" · after deadline":""}</span>
    </div>)}
    {!!day.deferred?.length&&<p>Deferred · {day.deferred.map(t=>t.title).join(", ")}</p>}
    {notice&&<p role="status">{notice}</p>}
    {error&&<p role="alert">{error}</p>}
    <fieldset disabled={busy}>
      {!proposal?<>{!!day.shortfall&&<>
        <p>{options.length?"Preview a recovery option.":"No automatic fix fits. Try changing availability."}</p>
        <div className="actions">{options.map(o=><button key={o.title} onClick={()=>compare(o.change)}>{o.title}</button>)}</div>
      </>}
      <form className="simulation" onSubmit={e=>{e.preventDefault();simulate()}}>
        <label htmlFor="what-if">What if my plans change?</label>
        <div className="actions">
          <input id="what-if" value={request} onChange={e=>setRequest(e.target.value)}
            placeholder="I only have 30 minutes today" required maxLength={220}/>
          <button type="submit">Preview request</button>
        </div>
        <p>Type one change at a time. Nothing is saved until you confirm.</p>
        <details><summary>Examples you can try</summary>
          <div className="actions">
            {["30 minutes today","Add 15 minutes tomorrow","Take the next 3 days off","Extend my deadline by 2 days",
              ...(day.sessions.some(t=>t.remaining)?["Pause "+day.sessions.find(t=>t.remaining)!.title+" for 2 days"]:[])
            ].map(example=><button type="button" className="plain" key={example} onClick={()=>setRequest(example)}>{example}</button>)}
          </div>
          <p>Breaks start today. Use “30 minutes left today” to keep time already logged, or pause a planned task or topic by its exact name.</p>
        </details>
      </form>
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
        {impact&&<>
          <p><strong>{impact.movedMinutes} min moved</strong> · {impact.availableDelta===0?"Availability unchanged":Math.abs(impact.availableDelta)+" min "+(impact.availableDelta<0?"less":"more")+" available"}</p>
          {impact.forecastDays!==null&&impact.forecastDays!==0&&<p>Expected finish shifts {Math.abs(impact.forecastDays)} {Math.abs(impact.forecastDays)===1?"day":"days"} {impact.forecastDays>0?"later":"earlier"}.</p>}
          {impact.capacity.map(d=><p key={d.date}>{label(d.date)} · {d.from} min → {d.to?d.to+" min":"Day off"}</p>)}
          {impact.changes.map(t=><p key={t.id}>{t.title} ({t.minutes} min) · {t.from?label(t.from):"Unscheduled"} → {t.to===null?"Deferred":t.to?label(t.to):"Unscheduled"}
            {t.resume&&" · resumes from "+label(t.resume)}</p>)}
          {proposal.after.budget<=proposal.after.spent+reviewed&&proposal.after.reserved>0&&<p>There’s no time left for revision today. Unfinished cards stay due.</p>}
          {!impact.changes.length&&<p>No tasks move.</p>}
          {!!impact.missingMinutes&&<p role="status">{impact.missingMinutes} min would miss the deadline. {proposal.options[0]?.title??"Check your availability before confirming."}</p>}
        </>}
        <div className="actions"><button onClick={confirm}>Confirm changes</button><button onClick={cancel}>Cancel</button></div>
      </>}
    </fieldset>
  </section>;
}
