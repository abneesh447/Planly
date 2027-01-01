import test from "node:test";
import assert from "node:assert/strict";
import {retry,historyOf,record,reviewTime,practice,dueCards} from "../lib/cards.ts";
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
test("only studied cards matching topic, source, difficulty and frequency count",()=>{
  const start="2027-01-01";
  const rule={topic:"French",source:"Unit 4",difficulty:"Easy",limit:1,every:7,start};
  const card={...practice(start)[0]!,...rule,difficulty:"Easy" as const,question:"Bonjour?",answer:"Hello"};
  const pool=[card,{...card,id:"other",topic:"Reading"},{...card,id:"future",due:"2028-01-01"},
    {...card,id:"later",studied:false},{...card,id:"old",source:"Unit 3"},
    {...card,id:"hard",difficulty:"Hard" as const}];
  assert.deepEqual(dueCards(pool,start,rule),[card]);
  assert.equal(dueCards(pool,"2027-01-02",rule).length,0);
  assert.equal(dueCards(pool,"2027-01-08",rule).length,1);
  assert.deepEqual(dueCards(pool,start,{...rule,topic:"History"}),[]);
});
test("a daily cap never replenishes after a rating or refresh",()=>{
  const start="2027-02-01";
  const rule={topic:"",source:"",difficulty:"",limit:1,every:1,start};
  const cards=practice(start);
  const [first]=dueCards(cards,start,rule);
  assert.equal(dueCards(cards,start,rule)[0]?.id,first?.id);
  const updated=cards.map(c=>c===first?record(c,start,"got"):c);
  assert.deepEqual(reviewTime(updated,start,rule),{reviewed:5,reserved:0});
  assert.equal(dueCards(updated,"2027-02-02",rule).length,1);
});

test("a retry can resolve a mistake without inflating scheduled accuracy",()=>{
  const date="2027-01-01";
  const card=record(practice(date)[0]!,date,"partial");
  assert.equal(card.mistake?.resolved,false);
  card.mistake!.note="Check the left half.";
  const later=retry(card,false);
  const resolved=retry(later,true);
  assert.equal(resolved.mistake?.resolved,true);
  assert.equal(resolved.mistake?.retries,2);
  assert.equal(resolved.due,card.due);
  assert.deepEqual(historyOf(resolved),historyOf(card));
  const again=record(resolved,resolved.due,"missed");
  assert.equal(again.mistake?.note,card.mistake.note);
  assert.equal(again.mistake?.resolved,false);
  assert.equal(historyOf(again).length,2);
});
test("an old card retains its single known attempt",()=>{
  const card={...practice("2027-01-02")[0]!,lastReviewed:"2027-01-01",rating:"got" as const};
  assert.equal(historyOf(record(card,card.due,"got")).length,2);
});
