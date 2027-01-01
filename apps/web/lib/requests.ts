import {shift,type Day} from "./model.ts";
import {budget} from "./replan.ts";
import type {Change} from "./recovery.ts";

const clean=(s:string)=>s.trim().toLowerCase().replace(/\s+/g," ");
const help="Try “30 minutes today”, “Take tomorrow off” or “Extend my deadline by 2 days”.";

// Accept one complete request. Avoid guessing dates or applying half of a compound edit.
export function parseRequest(input:string,day:Day,reviewed=0):Change{
  const counts=["zero","one","two","three","four","five","six","seven","eight","nine","ten"];
  const text=clean(input).replace(/[.?!]+$/,"").replace(/^(?:please |what if i |can i )/,"")
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)(?= (?:days?|hours?|minutes?)\b)/g,
      word=>String(counts.indexOf(word)));
  if(!text||text.length>220)throw new Error(help);
  function date(value:string){
    return value==="today"?day.date:value==="tomorrow"?shift(day.date,1):value;
  }
  const time=text.match(/^(?:(?:i )?(?:only have|have only|have|can study for|set|add|remove|study for) )?(\d{1,4}(?:\.\d{1,2})?)\s*(h|hr|hrs|hours?|m|mins?|minutes?)( left)? (?:on |for )?(today|tomorrow|\d{4}-\d{2}-\d{2})$/);
  if(time){
    const when=date(time[4]!);
    const amount=Number(time[1])*(time[2]!.startsWith("h")?60:1);
    const relative=text.startsWith("add ")||text.startsWith("remove ");
    if(time[3]&&(relative||when!==day.date))throw new Error(help);
    const minutes=relative?budget(day,when)+(text.startsWith("add ")?amount:-amount)
      :amount+(time[3]?day.spent+reviewed:0);
    return {kind:"hours",date:when,minutes};
  }
  const off=text.match(/^(?:take |mark )?(today|tomorrow|\d{4}-\d{2}-\d{2}) (?:off|as leave)$/);
  if(off)return off[1]==="today"?{kind:"break",days:1}:{kind:"hours",date:date(off[1]!),minutes:0};
  const leave=text.match(/^(?:take )?(?:the )?(?:next )?(\d{1,3}) days? off$/);
  if(leave)return {kind:"break",days:Number(leave[1])};
  const extend=text.match(/^extend (?:my |the )?deadline by (\d{1,3}) days?$/);
  if(extend)return {kind:"deadline",deadline:shift(day.deadline,Number(extend[1]))};
  const due=text.match(/^(?:move|set|change) (?:my |the )?deadline to (today|tomorrow|\d{4}-\d{2}-\d{2})$/);
  if(due)return {kind:"deadline",deadline:date(due[1]!)};
  const pause=text.match(/^pause (.+) for (\d{1,3}) days?$/);
  if(pause){
    const query=pause[1]!;
    const tasks=day.sessions.filter(t=>t.remaining>0);
    const groups=tasks.filter(t=>clean(t.group??day.goal)===query);
    const titles=tasks.filter(t=>clean(t.title)===query);
    if(groups.length&&titles.some(t=>!groups.includes(t))||!groups.length&&titles.length>1)
      throw new Error("Several tasks match. Use an exact topic name instead.");
    const matches=groups.length?groups:titles;
    if(!matches.length)throw new Error("Use the exact title or topic of a pending task in your plan.");
    return {kind:"pause",ids:matches.map(t=>t.id),days:Number(pause[2])};
  }
  throw new Error(help);
}
