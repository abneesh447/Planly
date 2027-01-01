import test from "node:test";
import assert from "node:assert/strict";
import {demo,shift} from "../lib/model.ts";
import {parseRequest} from "../lib/requests.ts";
import {preview} from "../lib/recovery.ts";
import {replan} from "../lib/replan.ts";
import {apply} from "../lib/actions.ts";

const date="2027-12-31";
const day=demo(date);
test("simulate reduced capacity without changing the original plan",()=>{
  const before=structuredClone(day);
  const result=preview(day,0,parseRequest("I only have 30 minutes today.",day));
  assert.equal(result.after.budget,30);
  assert.equal(result.impact.availableDelta,-60);
  assert.equal(result.impact.movedMinutes,45);
  assert.equal(result.impact.changes.length,2);
  assert.equal(result.after.deadline,day.deadline);
  assert.deepEqual(day,before);
  assert.deepEqual(preview(day,0,parseRequest("30 min today",day)),result);
});
test("relative dates, fractional hours and time already spent",()=>{
  const worked=apply(day,"pairs",{kind:"partial",minutes:10});
  assert.deepEqual(parseRequest("Add 15 min tomorrow",day),{kind:"hours",date:"2028-01-01",minutes:105});
  assert.deepEqual(parseRequest("1.5 hours on 2028-01-02",day),{kind:"hours",date:"2028-01-02",minutes:90});
  const draft=preview(worked,5,parseRequest("30 minutes left today",worked,5));
  assert.equal(draft.after.budget,45);
  assert.equal(draft.after.spent,10);
  assert.equal(draft.after.sessions[0]!.remaining,15);
  const off=preview(worked,5,parseRequest("What if I take the next three days off?",worked));
  assert.equal(off.after.budget,15);
  assert.ok(off.after.sessions.every(t=>t.date>="2028-01-03"));
  assert.equal(off.after.shortfall,0);
});
test("pause by worksheet topic survives recalculation and does not pause unrelated tasks",()=>{
  const custom=structuredClone(day);
  custom.sessions[0]!.group="French";
  custom.sessions[0]!.title="Workbook";
  const result=preview(custom,0,parseRequest("Pause French for 2 days",custom));
  assert.equal(result.impact.changes.length,1);
  assert.equal(result.after.sessions[1]?.date,date);
  assert.ok(result.after.sessions[0]!.date>="2028-01-02");
  const refreshed=replan(result.after,shift(date,1),0);
  assert.ok(refreshed.sessions[0]!.date>="2028-01-02");
  assert.equal(result.impact.movedMinutes,25);
});
test("deadline changes report shortfalls and leave the original deadline intact",()=>{
  const earlier=preview(day,0,parseRequest("Move my deadline to today",day));
  assert.equal(earlier.impact.deadlineBefore,"2028-01-03");
  assert.equal(earlier.impact.deadlineAfter,date);
  assert.equal(earlier.impact.missingMinutes,30);
  assert.equal(preview(day,0,parseRequest("Extend my deadline by 2 days",day)).after.deadline,"2028-01-05");
});
test("ambiguous or invalid edits never partially execute",()=>{
  for(const text of ["Pause algebra for 3 days","Tomorrow","Tomorrow off and add 1 hour today",
    "Take 15 days off","-1 hour today","25 hours tomorrow","Set deadline to 2028-02-30","0.5 minutes today"]){
    assert.throws(()=>preview(day,0,parseRequest(text,day)),text);
  }
});
