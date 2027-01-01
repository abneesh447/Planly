import {mergeSheet,completeItem,planItem,sheetSessionId,syncSessions} from "./sheets.ts";
import type {Sheet} from "./worksheet.ts";
import {report,track} from "./metrics.ts";
import type {WeeklyMetrics} from "../../../packages/planner/src/metrics.ts";
import {preview,recovery,type Change,type Preview,type Choice} from "./recovery.ts";
import {replan} from "./replan.ts";
import {apply,type Action} from "./actions.ts";
import {demo,studyDay,type Day} from "./model.ts";
import {dueCards,type Rule,record,practice,reviewTime,type Card,type Rating} from "./cards.ts";

export type TodayData = {day:Day; reviewed:number; options?:Choice[]; weekly?:WeeklyMetrics};
export type ReviewData = {date:string; cards:Card[]; rule?:Rule};
export const base=process.env.NEXT_PUBLIC_PLANLY_API_BASE?.replace(/\/$/,"") || "";

export function remote(url:string){
  async function request<T>(path:string,body?:object):Promise<T>{
    const response=await fetch(url+path,{
      method:body?"POST":"GET",credentials:"include",cache:"no-store",
      signal:AbortSignal.timeout(12000),
      ...(body?{body:JSON.stringify(body),headers:{"Content-Type":"application/json"}}:{})
    });
    if(!response.ok)throw new Error("Planly API returned "+response.status+". Reload to check your saved progress.");
    return response.json();
  }
  return {
    preview:(day:Day,change:Change)=>request<Preview>("/plan/preview",{studyDate:day.date,change}),
    confirm:(result:Preview,eventId:string)=>{
      if(!result.token)throw new Error("Missing server preview token. Preview again.");
      return request<TodayData>("/plan/confirm",{token:result.token,eventId});
    },
    today:()=>request<TodayData>("/plan/today"),
    importSheet:(sheet:Sheet)=>request<ReviewData>("/sheets/import",{sheet}),
    planItem:(id:string)=>request<ReviewData>("/sheets/plan",{id}),
    completeItem:(id:string)=>request<ReviewData>("/sheets/complete",{id}),
    saveRule:(rule:Rule|null)=>request<ReviewData>("/reviews/rule",{rule}),
    saveCard:(card:Card)=>request<ReviewData>("/reviews/cards",{card}),
    reviews:()=>request<ReviewData>("/reviews/due"),
    task:(day:Day,id:string,event:Action,eventId:string)=>request<TodayData>(
      "/tasks/"+encodeURIComponent(id)+"/events",{eventId,studyDate:day.date,...event}),
    attempt:(card:Card,date:string,rating:Rating,eventId:string)=>request<Card>(
      "/reviews/"+encodeURIComponent(card.id)+"/attempts",{eventId,studyDate:date,rating})
  };
}

function localCards(date:string,seed=true):Card[]{
  const value=localStorage.getItem("planly-cards");
  if(value){
    const cards:Card[]=JSON.parse(value);
    return cards.map(c=>!c.mistake&&c.lastReviewed&&c.rating&&c.rating!=="got"?
      {...c,mistake:{note:"",date:c.lastReviewed,resolved:false,retries:0}}:c);
  }
  const cards=practice(date);
  if(seed)localStorage.setItem("planly-cards",JSON.stringify(cards));
  return cards;
}
function localRule():Rule|undefined{
  return JSON.parse(localStorage.getItem("planly-rule")??"null")??undefined;
}
function sameDay(date:string){
  if(date!==studyDay())throw new Error("A new study day has started. Reload to update your plan.");
}
function persist(day:Day,reviewed:number):TodayData{
  localStorage.setItem("planly-demo-"+day.date,JSON.stringify(day));
  const weekly=report(day.date,localCards(day.date),key=>localStorage.getItem(key));
  return {day,reviewed,weekly,options:recovery(day,reviewed)};
}
// Simulations must not initialise, update or repair browser storage.
function readToday(seed=false){
    const date=studyDay();
    const latest=Object.keys(localStorage).filter(k=>/^planly-demo-\d{4}-\d{2}-\d{2}$/.test(k)&&k<="planly-demo-"+date).sort().at(-1);
    const saved=latest?localStorage.getItem(latest):null;
    const day:Day=saved?JSON.parse(saved):demo(date);
    const cards=localCards(date,seed);
    const {reviewed,reserved}=reviewTime(cards,date,localRule());
    const current=replan({...day,reserved},date,reviewed);
    const synced=syncSessions(current,cards);
    const changed=synced.completed.length>0||synced.day.sessions.length!==current.sessions.length;
    const updated=track(changed?replan(synced.day,date,reviewed):current,day);
    for(const id of synced.completed){
      const task=updated.sessions.find(s=>s.id===id)!;
      updated.metrics!.push({date,kind:"done",id:"import:"+id,sessionId:id,title:task.title,minutes:null});
    }
    return {day:updated,reviewed};
}
const local={
  async preview(day:Day,change:Change){
    sameDay(day.date);
    const current=readToday();
    if(JSON.stringify(day)!==JSON.stringify(current.day))throw new Error("Plan changed. Reload this page.");
    return preview(current.day,current.reviewed,change);
  },
  async confirm(result:Preview){
    sameDay(result.before.date);
    const current=readToday();
    if(JSON.stringify(current.day)!==JSON.stringify(result.before))throw new Error("Plan changed. Reload and preview again.");
    return persist(track(result.after,current.day),current.reviewed);
  },
  async today():Promise<TodayData>{
    const {day:updated,reviewed}=readToday(true);
    return persist(updated,reviewed);
  },
  async importSheet(sheet:Sheet){
    const date=studyDay();
    const result=mergeSheet(localCards(date),sheet,date);
    localStorage.setItem("planly-cards",JSON.stringify(result.cards));
    await local.today();
    return local.reviews();
  },
  async planItem(id:string){
    const cards=localCards(studyDay());
    const item=cards.find(c=>c.id===id);
    if(!item)throw new Error("Item unavailable. Reload the page.");
    const planned=planItem(item);
    localStorage.setItem("planly-cards",JSON.stringify(cards.map(c=>c.id===id?planned:c)));
    await local.today();
    return local.reviews();
  },
  async completeItem(id:string){
    const date=studyDay();
    const cards=localCards(date);
    const item=cards.find(c=>c.id===id);
    if(!item)throw new Error("Item unavailable. Reload the page.");
    const done=completeItem(item,date);
    localStorage.setItem("planly-cards",JSON.stringify(cards.map(c=>c.id===id?done:c)));
    await local.today();
    return local.reviews();
  },
  async saveRule(rule:Rule|null){
    if(rule)localStorage.setItem("planly-rule",JSON.stringify(rule));
    else localStorage.removeItem("planly-rule");
    return local.reviews();
  },
  async saveCard(card:Card){
    const cards=localCards(studyDay());
    const existing=cards.find(c=>c.id===card.id);
    if(existing){
      if(existing.lastReviewed!==card.lastReviewed)throw new Error("This card changed. Reload the page.");
      Object.assign(existing,card);
    }else cards.push(card);
    localStorage.setItem("planly-cards",JSON.stringify(cards));
    return local.reviews();
  },
  async reviews():Promise<ReviewData>{
    const date=studyDay();
    return {date,cards:localCards(date),rule:localRule()};
  },
  async task(day:Day,id:string,event:Action,eventId:string){
    sameDay(day.date);
    const current=await local.today();
    if(JSON.stringify(day)!==JSON.stringify(current.day))throw new Error("Plan changed. Reload this page.");
    const applied=apply(day,id,event);
    if(event.kind==="done"&&id.startsWith("sheet:")){
      const cards=localCards(day.date);
      const result=cards.map(c=>c.sheet?.planned&&sheetSessionId(c)===id?completeItem(c,day.date):c);
      localStorage.setItem("planly-cards",JSON.stringify(result));
      applied.reserved=reviewTime(result,day.date,localRule()).reserved;
    }
    const updated=replan(applied,day.date,current.reviewed);
    return persist(track(updated,day,{id,event,eventId}),current.reviewed);
  },
  async attempt(card:Card,date:string,rating:Rating){
    sameDay(date);
    const cards=localCards(date);
    const existing=dueCards(cards,date,localRule()).find(c=>c.id===card.id);
    if(!existing)throw new Error("Card unavailable. Reload this page.");
    const reviewed=record(existing,date,rating);
    localStorage.setItem("planly-cards",JSON.stringify(cards.map(c=>c.id===card.id?reviewed:c)));
    return reviewed;
  }
};
export const api=base?remote(base):local;
