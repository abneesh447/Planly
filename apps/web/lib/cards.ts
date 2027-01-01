import type {Attempt} from "../../../packages/planner/src/mastery.ts";
import {nextReview,type Rating} from "../../../packages/planner/src/revision.ts";
export type {Rating};
export type Difficulty="Easy"|"Medium"|"Hard";
export type Rule={topic:string;source:string;difficulty:string;every:number;limit:number;start:string};
export type Mistake={note:string;date:string;resolved:boolean;retries:number};
export type Card={id:string;sheet?:{key:string;completed:boolean;planned?:boolean};attempts?:Attempt[];mistake?:Mistake;source?:string;difficulty?:Difficulty;studied?:boolean;topic:string;question:string;answer:string;minutes:number;due:string;rating?:Rating;lastReviewed?:string;interval?:number};
export function practice(date:string):Card[]{
  return [
    {id:"lower",topic:"Binary search",minutes:5,due:date,
     question:"How do you find the first occurrence of a target in a sorted array with duplicates?",
     answer:"When the middle value matches, save its index and keep searching to the left. Return the last saved index, or −1 if there was no match."},
    {id:"prefix",topic:"Arrays",minutes:5,due:date,
     question:"How can you answer many range-sum queries on an unchanged array in constant time per query?",
     answer:"Build a prefix sum array with prefix[0] = 0. For an inclusive range from L to R, subtract prefix[L] from prefix[R + 1]."}
  ];
}
export const sourceOf=(card:Card)=>card.source||"Sample sheet";
export const difficultyOf=(card:Card)=>card.difficulty||"Medium";
export function matches(c:Card,rule?:Rule){
  return c.sheet?.completed!==false && c.studied!==false && (!rule ||
    ((!rule.topic||c.topic===rule.topic) && (!rule.source||sourceOf(c)===rule.source)
      && (!rule.difficulty||difficultyOf(c)===rule.difficulty)));
}

export function nextPractice(rule:Rule,date:string){
  const days=(Date.parse(date)-Date.parse(rule.start))/86400000;
  if(days<0)return rule.start;
  const offset=(rule.every-days%rule.every)%rule.every;
  return new Date(Date.parse(date)+offset*86400000).toISOString().slice(0,10);
}

// Reproducible daily sample. Keep older due dates first and use a daily tie-break.
function orderKey(seed:string){
  let n=0;
  for(const ch of seed)n=(Math.imul(n,31)+ch.charCodeAt(0))|0;
  return Math.imul(n,2654435761)>>>0;
}
export function dueCards(cards:Card[], date:string,rule?:Rule){
  if(rule&&nextPractice(rule,date)!==date)return [];
  const pool=cards.filter(c=>matches(c,rule));
  const done=pool.filter(c=>c.lastReviewed===date).length;
  return pool.filter(c=>c.due<=date&&c.lastReviewed!==date)
    .sort((a,b)=>a.due.localeCompare(b.due)||
      (rule?orderKey(a.id+date)-orderKey(b.id+date):0))
    .slice(0,rule?Math.max(0,rule.limit-done):pool.length);
}

export function record(card:Card,date:string,rating:Rating):Card{
  if(card.due>date||card.lastReviewed===date) throw new Error("Already reviewed.");
  const attempts=[...historyOf(card),{date,rating,topic:card.topic}];
  const mistake=rating==="got"
    ?card.mistake&&{...card.mistake,resolved:true}
    :{note:card.mistake?.note??"",date,resolved:false,retries:card.mistake?.retries??0};
  return {...card,...nextReview(date,rating,card.interval),lastReviewed:date,rating,attempts,mistake};
}
export function reviewTime(cards:Card[],date:string,rule?:Rule){
  const sum=(items:Card[])=>items.reduce((n,c)=>n+c.minutes,0);
  return {reserved:sum(dueCards(cards,date,rule)),reviewed:sum(cards.filter(c=>c.lastReviewed===date))};
}

// Import the last known rating of older cards once. Never invent earlier attempts.
export function historyOf(card:Card):Attempt[]{
  if(card.attempts)return card.attempts;
  return card.lastReviewed&&card.rating?[{date:card.lastReviewed,topic:card.topic,rating:card.rating}]:[];
}

export function retry(card:Card,remembered:boolean):Card{
  if(!card.mistake)throw new Error("This card is not in the notebook.");
  return {...card,mistake:{...card.mistake,resolved:remembered,retries:card.mistake.retries+1}};
}
