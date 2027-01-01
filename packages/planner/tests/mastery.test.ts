import test from "node:test";
import assert from "node:assert/strict";
import {topicMastery,type Attempt} from "../src/index.ts";

test("mastery merges equivalent topics and separates sparse evidence from zero accuracy",()=>{
  const sample:Attempt={topic:"  history",date:"2027-01-01",rating:"got"};
  const [row,empty]=topicMastery(["History","Physics"],[sample,{...sample,rating:"partial"}]);
  assert.equal(row?.accuracy,50);
  assert.equal(row?.attempts,2);
  assert.equal(row?.status,"Not enough data");
  assert.equal(empty?.accuracy,null);
  assert.equal(empty?.attempts,0);
});
test("mastery thresholds use unrounded full recall ratios",()=>{
  for(const [correct,status] of [[0,"Shaky"],[2,"Shaky"],[3,"Improving"],[4,"Strong"],[5,"Strong"]] as const){
    const attempts=Array.from({length:5},(_,i):Attempt=>({
      topic:"Geography",date:"2027-02-0"+(i+1),rating:i<correct?"got":"missed"
    }));
    const row=topicMastery([],attempts)[0]!;
    assert.equal(row.status,status);
    assert.equal(row.correct,correct);
  }
});
