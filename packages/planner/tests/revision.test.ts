import test from "node:test";
import assert from "node:assert/strict";
import {nextReview} from "../src/index.ts";

test("review intervals depend on recall and calendar days",()=>{
  assert.equal(nextReview("2028-02-28","missed",20).due,"2028-02-29");
  assert.equal(nextReview("2027-12-31","partial").due,"2028-01-02");
  assert.equal(nextReview("2027-12-31","got").due,"2028-01-04");
  assert.equal(nextReview("2027-12-31","got",4).interval,8);
  assert.equal(nextReview("2027-12-31","got",25).interval,30);
  assert.throws(()=>nextReview("2027-02-29","missed"));
});
