import test from "node:test";
import assert from "node:assert/strict";
import {apply} from "../lib/actions.ts";
import {demo} from "../lib/model.ts";
import {report,track} from "../lib/metrics.ts";
import {practice,record} from "../lib/cards.ts";
import {replan} from "../lib/replan.ts";

test("daily snapshots count a partial task once across days and distinguish skips from moves",()=>{
  const first=track(demo("2027-01-01"));
  const partial={kind:"partial",minutes:10} as const;
  const p=track(apply(first,"pairs",partial),first,{event:partial,eventId:"1",id:"pairs"});
  const skip={kind:"skip"} as const;
  const a=track(apply(p,"pairs",skip),p,{event:skip,eventId:"2",id:"pairs"});
  const next=track(replan(a,"2027-01-02",0),a);
  const done={kind:"done",actual:30} as const;
  const b=track(apply(next,"pairs",done),next,{event:done,eventId:"3",id:"pairs"});
  const move={kind:"move",date:"2027-01-04"} as const;
  const c=track(apply(b,"window",move),b,{event:move,eventId:"4",id:"window"});
  assert.deepEqual(track(c,c),c);
  const saved=new Map([a,c].map(day=>["planly-demo-"+day.date,JSON.stringify(day)]));
  const cards=[record(practice(c.date)[0]!,c.date,"got")];
  const result=report(c.date,cards,key=>saved.get(key)??null);
  assert.equal(result.planned,4);
  assert.equal(result.skips,1);
  assert.equal(result.loggedMinutes,30);
  assert.equal(result.days.at(-1)?.loggedMinutes,20);
  assert.equal(result.effort.difference,5);
  assert.equal(result.topics[0]?.accuracy,100);
  assert.equal(result.forecasts[0]?.changeDays,2);
});
test("legacy activity without timing records is never estimated",()=>{
  const old=demo("2027-01-01");
  old.spent=45;
  const result=report(old.date,[],()=>JSON.stringify(old));
  assert.equal(result.loggedMinutes,0);
  assert.equal(result.completed,0);
});
