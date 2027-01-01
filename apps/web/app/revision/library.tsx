import {useState,type FormEvent} from "react";
import {api,type ReviewData} from "../../lib/api.ts";
import {sourceOf,difficultyOf,type Card,type Difficulty} from "../../lib/cards.ts";

const levels=["Easy","Medium","Hard"];
const options=(items:string[])=>[...new Set(items)].sort().map(v=><option key={v}>{v}</option>);

export function Library({data,update}:{data:ReviewData;update:(data:ReviewData)=>void}){
  const {cards,date,rule}=data;
  const [message,setMessage]=useState("");
  const [saving,setSaving]=useState(false);
  async function save(operation:()=>Promise<ReviewData>,notice:string,form?:HTMLFormElement){
    setSaving(true);
    try{
      update(await operation());
      form?.reset();
      setMessage(notice);
    }catch(error){setMessage((error as Error).message)}
    finally{setSaving(false)}
  }
  function add(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form=e.currentTarget;
    const fields=new FormData(form);
    const value=(name:string)=>String(fields.get(name)??"").trim();
    const card:Card={id:crypto.randomUUID(),topic:value("topic"),source:value("source")||"My notes",
      question:value("question"),answer:value("answer"),difficulty:value("difficulty") as Difficulty,
      minutes:Number(value("minutes")),studied:fields.has("studied"),due:date};
    if(!card.topic||!card.question||!card.answer)return setMessage("Enter a topic, question and answer.");
    save(()=>api.saveCard(card),"Card saved to "+card.source+".",form);
  }
  function schedule(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const fields=new FormData(e.currentTarget);
    const value=(name:string)=>String(fields.get(name)??"");
    save(()=>api.saveRule({topic:value("topic"),source:value("source"),difficulty:value("difficulty"),
      every:Number(value("every")),limit:Number(value("limit")),start:date}),"Practice schedule saved.");
  }
  return <section className="library">
    <h3>My study material</h3>
    <p><a href="/sheets">Create or import a worksheet →</a></p>
    <p>Make a card from your notes, a worksheet or anything you’ve studied.</p>
    {message&&<p role="status">{message}</p>}
    <fieldset disabled={saving}>
      <details>
        <summary>Add a card</summary>
        <form onSubmit={add}>
          <div className="columns">
            <label>Topic<input name="topic" required maxLength={90} placeholder="Spanish vocabulary"/></label>
            <label>Worksheet or source<input name="source" maxLength={90} placeholder="Chapter 3"/></label>
          </div>
          <label>Question<textarea name="question" maxLength={1500} required placeholder="What does mañana mean?"/></label>
          <label>Answer<textarea name="answer" maxLength={4000} required placeholder="Tomorrow, or morning depending on context."/></label>
          <div className="columns">
            <label>Difficulty<select name="difficulty" defaultValue="Medium">{options(levels)}</select></label>
            <label>Minutes<input type="number" min="1" max="120" required name="minutes" defaultValue="5"/></label>
          </div>
          <label><input type="checkbox" defaultChecked name="studied"/> I’ve studied this material</label>
          <div className="actions"><button>Save card</button></div>
        </form>
      </details>
      <details>
        <summary>Practice schedule</summary>
        <p>Choose which studied cards can appear when due. Saving starts the schedule today.</p>
        <form onSubmit={schedule} key={JSON.stringify(rule)}>
          <div className="columns">
            <label>Practice topic<select name="topic" defaultValue={rule?.topic||""}><option value="">All topics</option>{options(cards.map(c=>c.topic))}</select></label>
            <label>Practice source<select name="source" defaultValue={rule?.source||""}><option value="">All sources</option>{options(cards.map(sourceOf))}</select></label>
            <label>Practice difficulty<select name="difficulty" defaultValue={rule?.difficulty||""}><option value="">All levels</option>{options(levels)}</select></label>
            <label>Frequency<select name="every" defaultValue={rule?.every??1}><option value="1">Daily</option><option value="2">Every other day</option><option value="7">Weekly</option></select></label>
            <label>Cards per session<input name="limit" type="number" required min="1" max="100" defaultValue={rule?.limit??3}/></label>
          </div>
          <div className="actions"><button>Save schedule</button>
          {rule&&<button type="button" onClick={()=>save(()=>api.saveRule(null),"Showing all studied cards when due.")}>Clear schedule</button>}</div>
        </form>
      </details>
      <details><summary>Card library ({cards.length})</summary>
        {cards.map(card=><div key={card.id} className="entry">
          <small>{card.topic} · {sourceOf(card)} · {difficultyOf(card)}</small>
          <p>{card.question}</p>
          {card.sheet&&!card.sheet.completed?<p>Pending · <a href="/sheets">Complete in Sheets</a></p>:<button onClick={()=>save(()=>api.saveCard({...card,studied:card.studied===false}),"Card status updated.")}>
            {card.studied===false?"Mark studied":"Pause card"}
          </button>}
        </div>)}
      </details>
    </fieldset>
  </section>;
}
