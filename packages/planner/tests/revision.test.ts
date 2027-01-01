import test from "node:test";
import assert from "node:assert/strict";
import {nextReview} from "../src/index.ts";

test("review intervals depend on recall and calendar days",()=>{
  assert.equal(nextReview("2028-02-28","missed",20).due,"2028-02-29");
  assert.equal(nextReview("2027-12-31","partial").due,"2028-01-01");
  assert.equal(nextReview("2027-12-31","got").due,"2028-01-03");
  assert.equal(nextReview("2027-12-31","got",4).interval,7);
  assert.equal(nextReview("2027-12-31","got",25).interval,30);
  assert.throws(()=>nextReview("2027-02-29","missed"));
});

test("missed, successful and partial reviews adjust the interval ladder",()=>{
  let review=nextReview("2027-01-01","missed",30);
  for(const expected of [1,3,7,14,30,30]){
    assert.equal(review.interval,expected);
    review=nextReview(review.due,"got",review.interval);
  }
  assert.equal(nextReview(review.due,"partial",30).interval,14);
  assert.equal(nextReview(review.due,"partial",7).interval,3);
});
