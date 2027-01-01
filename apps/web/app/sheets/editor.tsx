import {useState,type FormEvent} from "react";
import {headers,template,readText,validateSheet,type Sheet} from "../../lib/worksheet.ts";
import type {Card} from "../../lib/cards.ts";
import {mergeSheet,sheetCards} from "../../lib/sheets.ts";

const blank=()=>["","","","Medium","5","No",""];
type Props={cards:Card[];date:string;initial:string;save:(sheet:Sheet)=>Promise<void>;close:()=>void};

export function Editor({cards,date,initial,save,close}:Props){
  const [name,setName]=useState(initial);
  const [mode,setMode]=useState("Write rows");
  const [rows,setRows]=useState([blank()]);
  const [text,setText]=useState("");
  const [errors,setErrors]=useState<string[]>([]);
  const [busy,setBusy]=useState(false);
  const [preview,setPreview]=useState<ReturnType<typeof validateSheet>>();
  const result=preview&&mergeSheet(cards,preview.sheet,date);

  const completedKeys=new Set(result?sheetCards(result.cards,result.name).filter(c=>c.sheet?.completed).map(c=>c.sheet!.key):[]);
  function check(e:FormEvent){
    e.preventDefault();
    try{
      const data=validateSheet(name,mode==="Write rows"?[headers,...rows]:readText(text));
      setErrors(data.errors);
      if(!data.errors.length)setPreview(data);
    }catch(err){setErrors([(err as Error).message])}
  }
  async function load(file:File){
    setErrors([]);setBusy(true);setText("");
    try{
      if(!/\.(csv|tsv|txt)$/i.test(file.name))throw new Error("Use CSV or TSV, or copy cells from your workbook and paste them here.");
      if(file.size>1000000)throw new Error("Choose a file up to 1 MB.");
      setText(await file.text());
      if(!name.trim())setName(file.name.replace(/\.[^.]+$/,"").slice(0,90));
    }catch(err){setErrors([(err as Error).message])}
    finally{setBusy(false)}
  }
  async function confirm(){
    if(!preview||busy)return;
    setBusy(true);
    try{await save(preview.sheet)}
    catch(err){setErrors([(err as Error).message])}
    finally{setBusy(false)}
  }
  return <section className="library sheet-editor">
    <fieldset disabled={busy}>
      <div className="row"><h3>{preview?"Preview · "+preview.sheet.name:initial?"Add to your sheet":"Create a sheet"}</h3>
        <button className="plain" type="button" onClick={close}>Cancel</button>
      </div>
      {preview&&result?<>
        <p>{result.added} new · {result.updated} updated · {result.unchanged} unchanged</p>
        {preview.ignored.length>0&&<p>Ignored columns · {preview.ignored.join(", ")}</p>}
        <p>Matching IDs or questions update existing rows in this sheet. Completed items stay complete. Existing revision history is kept.</p>
        <div className="previewRows">{preview.sheet.rows.map(row=><div className="entry" key={row.key}>
          <small>{row.topic} · {row.difficulty} · {row.minutes} min · {completedKeys.has(row.key)?"Completed":"Pending"}</small>
          <div>{row.question}</div>{row.answer&&<p>{row.answer}</p>}
        </div>)}</div>
        <div className="actions">
          <button onClick={confirm}>Save sheet</button>
          <button className="plain" onClick={()=>{setPreview(undefined);setErrors([])}}>Edit rows</button>
        </div>
      </>:<form onSubmit={check}>
        <label>Sheet name<input required maxLength={90} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. History · World War I"/></label>
        <div className="actions">{["Write rows","Upload or paste"].map(m=>
          <button type="button" key={m} aria-pressed={mode===m} className={mode===m?"":"plain"} onClick={()=>{setMode(m);setErrors([])}}>{m}</button>)}</div>
        {mode==="Write rows"?<>
          {rows.map((row,i)=>{
            function set(col:number,value:string){
              setRows(rows.map((r,j)=>j===i?r.map((v,k)=>k===col?value:v):r));
            }
            return <div key={i} className="entry">
              <div className="row"><strong>Item {i+1}</strong>
                {rows.length>1&&<button type="button" className="plain" onClick={()=>setRows(rows.filter((_,j)=>i!==j))}>Remove row</button>}
              </div>
              <label>Question or task<input required maxLength={1500} placeholder="Explain the water cycle" value={row[0]} onChange={e=>set(0,e.target.value)}/></label>
              <label>Answer or notes (optional)<textarea maxLength={4000} value={row[1]} onChange={e=>set(1,e.target.value)}/></label>
              <div className="columns">
                <label>Topic<input maxLength={90} placeholder="Geography" value={row[2]} onChange={e=>set(2,e.target.value)}/></label>
                <label>Difficulty<select value={row[3]} onChange={e=>set(3,e.target.value)}><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
                <label>Minutes<input type="number" min="1" max="120" value={row[4]} onChange={e=>set(4,e.target.value)}/></label>
              </div>
              <label><input type="checkbox" checked={row[5]==="Yes"} onChange={e=>set(5,e.target.checked?"Yes":"No")}/> Already completed</label>
            </div>;
          })}
          <button type="button" className="plain" onClick={()=>setRows([...rows,blank()])}>+ Add row</button>
        </>:<>
          <p>Use a CSV or TSV file, or paste cells from Excel or Google Sheets including headers. Up to 1,000 rows and 1 MB.</p>
          <p>Start with a Question or Task column. Optional columns are Answer, Topic, Difficulty, Minutes, Completed (Yes/No) and ID. Keep IDs stable for updates.</p>
          <p><a download="Planly-example.csv" href={"data:text/csv;charset=utf-8,"+encodeURIComponent(template)}>Download sample CSV</a></p>
          <label>Choose file<input type="file" accept=".csv,.tsv,.txt" onChange={e=>{const file=e.target.files?.[0];if(file)void load(file);e.target.value=""}}/></label>
          <label>Paste or edit rows<textarea required rows={7} value={text} onChange={e=>setText(e.target.value)} placeholder={template}/></label>
        </>}
        <div className="actions"><button>Preview sheet</button></div>
      </form>}
      {errors.length>0&&<div role="alert">{errors.slice(0,8).map((err,i)=><div key={i}>{err}</div>)}{errors.length>8&&"More errors remain. Fix these first."}</div>}
    </fieldset>
  </section>;
}
