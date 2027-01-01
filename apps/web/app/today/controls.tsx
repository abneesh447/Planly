import {useState} from "react";
import type {Action} from "../../lib/actions.ts";
import {shift,type Session,type Day} from "../../lib/model.ts";

export default function Controls({day,first,rest,send}:{
  day:Day;first:Session;rest:Session[];send:(action:Action)=>void
}){
  const [form,setForm]=useState("");
  const [actual,setActual]=useState("");
  const tomorrow=shift(day.date,1);
  return <>
    {first.stuck && <p><strong>Retry step · </strong>{first.hint}</p>}
    <div className="actions">
      <button disabled={day.active===first.id} onClick={()=>send({kind:"start"})}>{day.active===first.id?"In focus":"Start"}</button>
      <button onClick={()=>send({kind:"done",actual:actual?Number(actual):undefined})}>Done</button>
      <button disabled={first.remaining<=1} onClick={()=>setForm("partial")}>Partial</button>
      <button onClick={()=>send({kind:"stuck"})}>Stuck</button>
      <button onClick={()=>send({kind:"skip"})}>Skip</button>
      <button onClick={()=>setForm("move")}>Move</button>
      <button disabled={!rest.length} onClick={()=>setForm("swap")}>Swap</button>
    </div>
    <details><summary>Log actual time with Done</summary>
      <label>Total minutes for this problem <input type="number" min="1" max="1440" value={actual} onChange={e=>setActual(e.target.value)}/></label>
      <p>Optional. Include earlier attempts. Three comparable results adjust future estimates.</p>
    </details>
    {form && <form className="actions" onSubmit={e=>{
      e.preventDefault();
      const value=String(new FormData(e.currentTarget).get("value"));
      if(form==="partial") send({kind:"partial",minutes:Number(value)});
      if(form==="move") send({kind:"move",date:value});
      if(form==="swap") send({kind:"swap",otherId:value});
      setForm("");
    }}>
      {form==="partial"&&<label>Minutes completed <input required name="value" type="number" min="1" max={first.remaining-1}/></label>}
      {form==="move"&&<label>Move to <input required name="value" type="date" min={tomorrow} max={day.deadline} defaultValue={tomorrow}/></label>}
      {form==="swap"&&<label>Focus instead <select name="value">{rest.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></label>}
      <button>Save</button><button type="button" onClick={()=>setForm("")}>Cancel</button>
    </form>}
  </>;
}
