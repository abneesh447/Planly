import test from "node:test";
import assert from "node:assert/strict";
import { feasible } from "../fixtures/scenarios.ts";
import { budgets } from "../src/capacity.ts";
import { place } from "../src/sessions.ts";

test("split across dates and cap sessions without double counting", () => {
  const task = { ...feasible.tasks[0]!, minutesPerUnit: 90, maxSessionMinutes: 30 };
  const days = budgets(feasible).days;
  assert.equal(place(task, 90, days, false).left, 90);
  const result = place({ ...task, splittable: true }, 90, days, false);
  assert.deepEqual(result.allocations.map(a => a.minutes), [30, 15, 30, 15]);
  assert.deepEqual(result.allocations.map(a => a.units), [0,0,0,1]);
  assert.equal(result.left, 0);
});

test("borrow buffer only when necessary for a deadline", () => {
  const days = budgets({ ...feasible, calendar: { through: feasible.studyDate,
    weekdayMinutes: 50, weekendMinutes: 0 } }).days;
  assert.equal(place(feasible.tasks[0]!, 50, days, true).left, 0);
  assert.equal(days[0]?.bufferUsed, 5);
});
