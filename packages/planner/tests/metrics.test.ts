import test from "node:test";
import assert from "node:assert/strict";
import {weeklyMetrics,forecastChange,compareEffort,studyDateAt,type MetricEvent} from "../src/index.ts";
import {start,weekEvents} from "../fixtures/week.ts";

test("seven-day handoff reconciles plans, partial work, skips, reviews and forecast changes",()=>{
  const week=weeklyMetrics(start,weekEvents);
  assert.deepEqual(week.days.map(d=>d.plannedMinutes),[50,0,40,0,60,0,0]);
  assert.deepEqual(week.days.map(d=>d.loggedMinutes),[25,10,0,15,0,0,0]);
  assert.equal(week.plannedMinutes,150);
  assert.equal(week.loggedMinutes,50);
  assert.equal(week.unmeasured,1);
  assert.equal(week.planned,5);
  assert.equal(week.completed,3);
  assert.equal(week.completionPercent,60);
  assert.equal(week.studyDates.length,6);
  assert.equal(week.completionsPerActiveDay,0.5);
  assert.deepEqual(week.carryover.map(t=>t.sessionId),["book","essay"]);
  assert.equal(week.skips,3);
  assert.deepEqual(week.skipCounts.map(s=>[s.sessionId,s.count]),[["piano",2],["essay",1]]);
  assert.deepEqual(week.effort,{planned:50,actual:50,samples:2,difference:0,meanAbsoluteError:5});
  assert.deepEqual(week.topics.map(t=>[t.topic,t.attempts,t.accuracy]),[["French",3,67],["Geography",1,0]]);
  assert.equal(week.forecasts[0]?.changeDays,2);
  assert.deepEqual(weeklyMetrics(start,[...weekEvents,...weekEvents]),week);
});
test("cutoff and week boundaries, including unplanned work",()=>{
  const zone="Asia/Kolkata";
  const events:MetricEvent[]=["2027-01-03T22:29Z","2027-01-03T22:30Z","2027-01-10T22:29Z","2027-01-10T22:30Z"]
    .map((stamp,i)=>({date:studyDateAt(new Date(stamp),zone),id:String(i),kind:"done",sessionId:String(i),title:"Read",minutes:15}));
  const result=weeklyMetrics(start,events);
  assert.deepEqual(result.studyDates,[start,"2027-01-10"]);
  assert.equal(result.completed,2);
  assert.equal(result.completionPercent,null);
});
test("missing, deferred, duplicate and invalid records",()=>{
  assert.equal(weeklyMetrics(start,[]).completionsPerActiveDay,null);
  assert.equal(compareEffort([]).meanAbsoluteError,null);
  assert.equal(forecastChange(null,start),null);
  assert.equal(forecastChange("2027-01-05",start),-1);
  const result=weeklyMetrics(start,[...weekEvents,
    {date:start,id:"duplicate",kind:"done",sessionId:"fr",title:"French",minutes:25},
    {date:"2027-01-10",id:"defer",kind:"defer",sessionId:"essay",title:"Essay"}]);
  assert.equal(result.loggedMinutes,50);
  assert.equal(result.deferred.length,1);
  assert.equal(result.carryover.length,1);
  assert.throws(()=>compareEffort([{planned:20,actual:-5}]));
  assert.throws(()=>weeklyMetrics("2027-02-29",[]));
});
