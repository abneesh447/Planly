import {preview,recovery,type Change,type Preview,type Choice} from "./recovery.ts";
import {replan} from "./replan.ts";
import {apply,type Action} from "./actions.ts";
import {demo,studyDay,type Day} from "./model.ts";
import {record,practice,reviewTime,type Card,type Rating} from "./cards.ts";

export type TodayData = {day:Day; reviewed:number; options?:Choice[]};
export type ReviewData = {date:string; cards:Card[]};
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
    reviews:()=>request<ReviewData>("/reviews/due"),
    task:(day:Day,id:string,event:Action,eventId:string)=>request<TodayData>(
      "/tasks/"+encodeURIComponent(id)+"/events",{eventId,studyDate:day.date,...event}),
    attempt:(card:Card,date:string,rating:Rating,eventId:string)=>request<Card>(
      "/reviews/"+encodeURIComponent(card.id)+"/attempts",{eventId,studyDate:date,rating})
  };
}

function localCards(date:string):Card[]{
  const value=localStorage.getItem("planly-cards");
  if(value)return JSON.parse(value);
  const cards=practice(date);
  localStorage.setItem("planly-cards",JSON.stringify(cards));
  return cards;
}
function sameDay(date:string){
  if(date!==studyDay())throw new Error("A new study day has started. Reload to update your plan.");
}
const local={
  async preview(day:Day,change:Change){
    sameDay(day.date);
    const current=await local.today();
    if(JSON.stringify(day)!==JSON.stringify(current.day))throw new Error("Plan changed. Reload this page.");
    return preview(current.day,current.reviewed,change);
  },
  async confirm(result:Preview){
    sameDay(result.before.date);
    const current=await local.today();
    if(JSON.stringify(current.day)!==JSON.stringify(result.before))throw new Error("Plan changed. Reload and preview again.");
    localStorage.setItem("planly-demo-"+result.after.date,JSON.stringify(result.after));
    return {day:result.after,reviewed:current.reviewed,options:result.options};
  },
  async today():Promise<TodayData>{
    const date=studyDay();
    const latest=Object.keys(localStorage).filter(k=>/^planly-demo-\d{4}-\d{2}-\d{2}$/.test(k)&&k<="planly-demo-"+date).sort().at(-1);
    const saved=latest?localStorage.getItem(latest):null;
    const day:Day=saved?JSON.parse(saved):demo(date);
    const {reviewed,reserved}=reviewTime(localCards(date),date);
    const updated=replan({...day,reserved},date,reviewed);
    localStorage.setItem("planly-demo-"+date,JSON.stringify(updated));
    return {day:updated,reviewed,options:recovery(updated,reviewed)};
  },
  async reviews(){
    const date=studyDay();
    return {date,cards:localCards(date)};
  },
  async task(day:Day,id:string,event:Action){
    sameDay(day.date);
    const current=await local.today();
    if(JSON.stringify(day)!==JSON.stringify(current.day))throw new Error("Plan changed. Reload this page.");
    const updated=replan(apply(day,id,event),day.date,current.reviewed);
    localStorage.setItem("planly-demo-"+updated.date,JSON.stringify(updated));
    return {...current,day:updated,options:recovery(updated,current.reviewed)};
  },
  async attempt(card:Card,date:string,rating:Rating){
    sameDay(date);
    const cards=localCards(date);
    const existing=cards.find(c=>c.id===card.id);
    if(!existing)throw new Error("Card unavailable. Reload this page.");
    const reviewed=record(existing,date,rating);
    localStorage.setItem("planly-cards",JSON.stringify(cards.map(c=>c.id===card.id?reviewed:c)));
    return reviewed;
  }
};
export const api=base?remote(base):local;
