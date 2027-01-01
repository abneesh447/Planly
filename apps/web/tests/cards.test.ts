import test from "node:test";
import assert from "node:assert/strict";
import {record,reviewTime,practice,dueCards} from "../lib/cards.ts";
test("review queue hides completed and future cards",()=>{
  const date="2027-01-01";
  const cards=practice(date);
  assert.equal(dueCards(cards,date).length,2);
  cards[0]!.lastReviewed=date;
  cards[1]!.due="2027-01-02";
  assert.equal(dueCards(cards,date).length,0);
});

test("review time moves from reserved to used once",()=>{
  const date="2027-01-01";
  const cards=practice(date);
  cards[0]=record(cards[0]!,date,"missed");
  assert.deepEqual(reviewTime(cards,date),{reserved:5,reviewed:5});
  assert.throws(()=>record(cards[0]!,date,"got"));
  assert.equal(dueCards(cards,"2027-01-02").length,2);
});
