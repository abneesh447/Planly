import test from "node:test";
import assert from "node:assert/strict";
import {demo} from "../lib/model.ts";
import {apply} from "../lib/actions.ts";
import {replan} from "../lib/replan.ts";

test("missed day preserves partial effort, completion and valid manual dates",()=>{
  let day=apply(demo("2027-01-01"),"pairs",{kind:"partial",minutes:10});
  day=apply(day,"merge",{kind:"done"});
  day=apply(day,"bounds",{kind:"move",date:"2027-01-04"});
  day.hours={"2027-01-03":0};
  const next=replan(day,"2027-01-03",0);
  assert.equal(next.completed,7);
  assert.equal(next.spent,0);
  assert.equal(next.sessions[0]?.remaining,15);
  assert.equal(next.sessions[1]?.date,"2027-01-04");
  assert.ok(next.sessions.every(s=>s.date!=="2027-01-03"));
  assert.deepEqual(replan(next,next.date,0),next);
});
test("zero availability gives no invented finish",()=>{
  const day=demo("2027-01-01");
  day.standard=0;
  const next=replan(day,day.date,0);
  assert.equal(next.forecast,null);
  assert.equal(next.shortfall,95);
});
test("reported times adjust only untouched sessions and never compound",()=>{
  let day=demo("2027-01-01");
  day.standard=150;
  for(const [id,actual] of [["pairs",50],["bounds",40],["merge",40]] as const){
    day=replan(apply(day,id,{kind:"done",actual}),day.date,0);
  }
  assert.equal(day.sessions.at(-1)?.remaining,60);
  assert.deepEqual(replan(day,day.date,0),day);
});
