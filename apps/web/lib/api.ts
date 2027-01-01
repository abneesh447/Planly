import {apply,type Action} from "./actions.ts";
import {demo,studyDay,type Day} from "./model.ts";
import {record,practice,reviewTime,type Card,type Rating} from "./cards.ts";

export type TodayData = {day:Day; reviewed:number};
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
  async today(){
    const date=studyDay();
    const saved=localStorage.getItem("planly-demo-"+date);
    const day:Day=saved?JSON.parse(saved):demo(date);
    const {reviewed,reserved}=reviewTime(localCards(date),date);
    return {day:{...day,reserved},reviewed};
  },
  async reviews(){
    const date=studyDay();
    return {date,cards:localCards(date)};
  },
  async task(day:Day,id:string,event:Action){
    sameDay(day.date);
    const current=await local.today();
    if(JSON.stringify(day)!==JSON.stringify(current.day))throw new Error("Plan changed. Reload this page.");
    const updated=apply(day,id,event);
    localStorage.setItem("planly-demo-"+updated.date,JSON.stringify(updated));
    return {...current,day:updated};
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
