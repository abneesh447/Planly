import test from "node:test";
import assert from "node:assert/strict";
import { demo } from "../lib/model.ts";

test("Today includes a first choice, remaining work, history and tomorrow",()=>{
  const day=demo("2027-01-01");
  assert.equal(day.sessions[0]?.title,"Two Sum II");
  assert.match(day.sessions[0]!.reason,/skipped 2/);
  assert.equal(day.history.length,10);
  assert.equal(day.forecast,"2027-01-02");
  assert.equal(day.sessions.filter(s=>s.date===day.date).length,3);
  assert.equal(day.sessions.at(-1)?.title,"Maximum sum subarray");
});
