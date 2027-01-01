import test from "node:test";
import assert from "node:assert/strict";
import {demo} from "../lib/model.ts";
import {apply} from "../lib/actions.ts";

const day=demo("2027-01-01");
test("start, partial, retry and done preserve work and count once",()=>{
  const active=apply(day,"pairs",{kind:"start"});
  assert.equal(active.active,"pairs");
  const partial=apply(active,"pairs",{kind:"partial",minutes:10});
  assert.equal(partial.sessions[0]?.remaining,15);
  const stuck=apply(partial,"pairs",{kind:"stuck"});
  assert.ok(stuck.sessions[0]?.stuck);
  const done=apply(stuck,"pairs",{kind:"done"});
  assert.equal(done.spent,25);
  assert.equal(done.completed,7);
  assert.equal(day.completed,6);
  assert.throws(()=>apply(done,"pairs",{kind:"done"}));
});
test("swap, skip and move preserve future work and check deadline",()=>{
  const swap=apply(day,"pairs",{kind:"swap",otherId:"merge"});
  assert.equal(swap.sessions[0]?.id,"merge");
  const skip=apply(swap,"merge",{kind:"skip"});
  assert.equal(skip.sessions[0]?.date,"2027-01-02");
  const move=apply(skip,"pairs",{kind:"move",date:"2027-01-04"});
  assert.equal(move.forecast,"2027-01-04");
  assert.throws(()=>apply(day,"pairs",{kind:"move",date:"2027-01-05"}));
});
