import test from "node:test";
import assert from "node:assert/strict";
import {estimateMinutes} from "../src/index.ts";

test("no learning from sparse, unrelated or invalid observations",()=>{
  const sample={planned:10,actual:15,group:"arrays"};
  assert.equal(estimateMinutes(20,"arrays",[sample,sample,{...sample,group:"sql"},{...sample,actual:0}]),20);
});
test("median pace handles an extreme outlier and caps extrapolation",()=>{
  const data=[15,15,300].map(actual=>({planned:10,actual,group:"arrays"}));
  assert.equal(estimateMinutes(20,"arrays",data),30);
  assert.equal(estimateMinutes(20,"arrays",data.map(s=>({...s,actual:100}))),40);
});
