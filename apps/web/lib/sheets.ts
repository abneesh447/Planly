import type {Day} from "./model.ts";
import type {Card} from "./cards.ts";
import type {Sheet} from "./worksheet.ts";

export function normalize(value:string){
  return value.trim().normalize("NFC").replace(/\s+/g," ").toLowerCase();
}

export function sheetCards(cards:Card[],name:string){
  return cards.filter(c=>c.sheet&&normalize(c.source??"")===normalize(name));
}

export function completeItem(card:Card,date:string):Card{
  if(!card.sheet)throw new Error("Select a worksheet item.");
  if(card.sheet.completed)return card;
  return {...card,sheet:{...card.sheet,completed:true},studied:true,due:date};
}

export function mergeSheet(cards:Card[],input:Sheet,date:string){
  const existing=sheetCards(cards,input.name);
  const name=existing[0]?.source??input.name;
  const byKey=new Map(existing.map(c=>[c.sheet!.key,c]));
  const changed=new Map<string,Card>();
  const created:Card[]=[];
  let unchanged=0;
  for(const row of input.rows){
    const prior=byKey.get(row.key);
    const fields={question:row.question,answer:row.answer||prior?.answer||"",
      minutes:row.minutes,difficulty:row.difficulty,topic:row.topic};
    if(prior){
      const next={...prior,...fields};
      const updated=row.completed?completeItem(next,date):next;
      if(JSON.stringify(updated)===JSON.stringify(prior))unchanged++;
      else changed.set(prior.id,updated);
    }else{
      created.push({...fields,id:crypto.randomUUID(),source:name,studied:row.completed,
        sheet:{key:row.key,completed:row.completed},due:date});
    }
  }
  return {name,added:created.length,updated:changed.size,unchanged,
    cards:[...cards.map(c=>changed.get(c.id)??c),...created]};
}

export function planItem(card:Card):Card{
  if(!card.sheet||card.sheet.completed)throw new Error("Choose a pending worksheet item.");
  return {...card,sheet:{...card.sheet,planned:true}};
}

export function sheetSessionId(card:Card){return "sheet:"+card.id}

/** Reconcile only explicitly linked items. Titles are never used to award progress. */
export function syncSessions(input:Day,cards:Card[]){
  const day=structuredClone(input);
  const sessions=new Map(day.sessions.map(s=>[s.id,s]));
  const retired=new Set(day.deferred?.map(t=>t.id));
  const completed:string[]=[];
  for(const card of cards){
    if(!card.sheet?.planned)continue;
    const id=sheetSessionId(card);
    const task=sessions.get(id);
    if(retired.has(id))continue;
    if(!task){
      if(card.sheet.completed)continue;
      const session={id,title:card.question,minutes:card.minutes,remaining:card.minutes,date:day.date,
        group:card.topic,reason:"From "+card.source,hint:"Try one small part, then check your notes for "+card.topic+"."};
      day.sessions.push(session);
      sessions.set(id,session);
      day.total++;
    }else if(task.remaining>0&&card.sheet.completed){
      // An external completion supplies no additional measured duration.
      task.remaining=0;
      day.completed++;
      const today=day.history.find(h=>h.date===day.date);
      if(today)today.count++;
      if(day.active===id)delete day.active;
      completed.push(id);
    }else if(task.remaining>0){
      task.title=card.question;
    }
  }
  return {day,completed};
}
