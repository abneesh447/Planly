import {nextReview,type Rating} from "../../../packages/planner/src/revision.ts";
export type {Rating};
export type Card={id:string;topic:string;question:string;answer:string;minutes:number;due:string;rating?:Rating;lastReviewed?:string;interval?:number};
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
export function dueCards(cards:Card[], date:string){
  return cards.filter(c=>c.due<=date && c.lastReviewed!==date).sort((a,b)=>a.due.localeCompare(b.due));
}

export function record(card:Card,date:string,rating:Rating):Card{
  if(card.due>date||card.lastReviewed===date) throw new Error("Already reviewed.");
  return {...card,...nextReview(date,rating,card.interval),lastReviewed:date,rating};
}
export function reviewTime(cards:Card[],date:string){
  const sum=(items:Card[])=>items.reduce((n,c)=>n+c.minutes,0);
  return {reserved:sum(dueCards(cards,date)),reviewed:sum(cards.filter(c=>c.lastReviewed===date))};
}
