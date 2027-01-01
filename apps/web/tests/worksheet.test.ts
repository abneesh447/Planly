import {demo} from "../lib/model.ts";
import {apply} from "../lib/actions.ts";
import {completeItem,planItem,syncSessions,sheetSessionId} from "../lib/sheets.ts";
import test from "node:test";
import assert from "node:assert/strict";
import {dueCards,record} from "../lib/cards.ts";
import {mergeSheet,sheetCards} from "../lib/sheets.ts";
import {template,validateSheet,readText} from "../lib/worksheet.ts";

test("quoted CSV, Unicode and multiline notes",()=>{
  const result=validateSheet("Reading",readText(template));
  assert.deepEqual(result.errors,[]);
  assert.equal(result.sheet.rows[1]?.question,'Translate "good morning" into French');
  const text='\uFEFFTask,Notes,Subject,Status\r\n"Read, summarise","Line 1\nLine 2",Français,Done';
  const card=validateSheet("Book",readText(text)).sheet.rows[0]!;
  assert.equal(card.answer,"Line 1\nLine 2");
  assert.equal(card.topic,"Français");
  assert.equal(card.completed,true);
});
test("spreadsheet paste, single-column tasks and semicolons",()=>{
  for(const sep of ["\t",";"]){
    const {sheet,errors}=validateSheet("Practice",readText("Task"+sep+"Minutes\nPlay a scale"+sep+"10"));
    assert.deepEqual(errors,[]);
    assert.equal(sheet.rows[0]?.minutes,10);
  }
  assert.equal(validateSheet("My list",readText("Task\nDraw a tree")).sheet.rows[0]?.completed,false);
});
test("invalid input shows row numbers and duplicate headers",()=>{
  assert.throws(()=>readText('Question\n"missing quote'),/line/);
  const bad=validateSheet("Test",readText("Task,Completed,Minutes\na,yes,2\n A ,maybe,-1\n,no,6"));
  assert.match(bad.errors.join(" "),/Row 3 .*Duplicate of row 2/);
  assert.match(bad.errors.join(" "),/Row 4/);
  assert.ok(validateSheet("Test",readText("Task,Question\na,b")).errors.length);
});
test("re-import matches a stable row ID even when the question changes",()=>{
  const {sheet}=validateSheet("Workbook",readText(template));
  const first=mergeSheet([],sheet,"2027-01-01");
  assert.equal(first.added,3);
  const same=mergeSheet(first.cards,{...sheet,name:" workbook "},"2027-01-02");
  assert.equal(same.unchanged,3);
  assert.deepEqual(first.cards,same.cards);
  sheet.rows[1]!.question="Translate good evening";
  const edited=mergeSheet(first.cards,sheet,"2027-01-03");
  assert.equal(edited.updated,1);
  assert.equal(edited.cards[1]?.id,first.cards[1]?.id);
  const another=mergeSheet(first.cards,{...sheet,name:"Second workbook"},"2027-01-01");
  assert.equal(sheetCards(another.cards,"Second workbook").length,3);
  assert.equal(another.cards.length,6);
});

test("only completed rows can be reviewed and reimport retains recall and pause state",()=>{
  const date="2027-01-02";
  const sheet=validateSheet("Workbook",readText(template)).sheet;
  const cards=mergeSheet([],sheet,date).cards;
  assert.equal(dueCards(cards,date).length,1);
  cards[0]=record(cards[0]!,date,"missed");
  cards[0].studied=false;
  sheet.rows[0]!.completed=false;
  sheet.rows[1]!.completed=true;
  const updated=mergeSheet(cards,sheet,date).cards;
  assert.deepEqual(updated[0],cards[0]);
  const rule={source:"Workbook",topic:"French",difficulty:"Easy",limit:3,every:1,start:date};
  assert.deepEqual(dueCards(updated,date,rule).map(c=>c.topic),["French"]);
  assert.equal(dueCards(updated,date,{...rule,topic:"Reading"}).length,0);
});

test("repeated solves replace the linked task once, preserving partial time and same-title tasks",()=>{
  const date="2027-02-16";
  const day=demo(date);
  const sheet=validateSheet("Workbook",readText("ID,Task,Done\n42,Two Sum II,no")).sheet;
  const cards=mergeSheet([],sheet,date).cards;
  cards[0]=planItem(cards[0]!);
  const id=sheetSessionId(cards[0]!);
  const pending=syncSessions(day,cards).day;
  assert.equal(pending.total,11);
  assert.deepEqual(syncSessions(pending,cards).day,pending);
  const partial=apply(pending,id,{kind:"partial",minutes:2});
  sheet.rows[0]!.completed=true;
  const solved=mergeSheet(cards,sheet,date).cards;
  const result=syncSessions(partial,solved);
  assert.deepEqual(result.completed,[id]);
  assert.equal(result.day.completed,7);
  assert.equal(result.day.spent,2);
  assert.equal(result.day.sessions[0]?.remaining,25);
  assert.equal(result.day.sessions.at(-1)?.remaining,0);
  const repeated=syncSessions(result.day,mergeSheet(solved,sheet,date).cards);
  assert.deepEqual(repeated.completed,[]);
  assert.deepEqual(repeated.day,result.day);
  assert.deepEqual(completeItem(solved[0]!,date),solved[0]);
});
