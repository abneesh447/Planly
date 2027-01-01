import test from "node:test";
import assert from "node:assert/strict";
import {demo,type Day} from "../lib/model.ts";
import {replan} from "../lib/replan.ts";
import {recovery,preview,changePlan} from "../lib/recovery.ts";

function wednesday():Day{
  const day=demo("2027-01-07");
  return {...day,goal:"20 problems",completed:10,total:20,deadline:"2027-01-08",
    reserved:0,standard:50,budget:50,sessions:Array.from({length:10},(_,i)=>({
      ...day.sessions[0]!,id:String(i),date:"2027-01-06",minutes:10,remaining:10
    }))};
}

test("Wednesday recovery offers only verified fixes without changing the original",()=>{
  const original=wednesday();
  const copy=structuredClone(original);
  const day=replan(original,original.date,0);
  assert.equal(day.sessions.filter(s=>s.date===day.date).length,5);
  assert.equal(day.sessions.filter(s=>s.date===day.deadline).length,5);
  const tight=replan({...original,standard:40},original.date,0);
  assert.equal(tight.shortfall,20);
  const choices=recovery(tight,0);
  assert.deepEqual(choices.map(c=>c.change.kind),["hours","extend","reduce"]);
  assert.match(choices[0]!.title,/20 min/);
  for(const {change} of choices){
    const result=preview(tight,0,change);
    assert.equal(result.after.shortfall,0);
    assert.equal(result.after.completed,10);
    assert.equal(result.before.deadline,"2027-01-08");
    if(change.kind==="reduce")assert.equal(result.after.deferred?.length,2);
  }
  assert.deepEqual(original,copy);
});

test("respect leave, preserve partial work and never invent an extension",()=>{
  const day=wednesday();
  day.sessions[0]!.remaining=5;
  day.standard=0;
  const empty=replan(day,day.date,0);
  assert.deepEqual(recovery(empty,0),[]);
  assert.throws(()=>changePlan(empty,0,{kind:"reduce",ids:["0"]}));
  const leave=changePlan(wednesday(),0,{kind:"hours",date:day.date,minutes:0});
  assert.ok(leave.sessions.every(s=>s.date!==day.date));
  assert.equal(recovery(leave,0).find(o=>o.change.kind==="hours")?.change.kind,"hours");
});
