import test from "node:test";
import assert from "node:assert/strict";
import { buildPlan } from "../src/index.ts";
import { competing, feasible, impossible, thursday, friday } from "../fixtures/scenarios.ts";

test("Wednesday recovery schedules five of the ten remaining problems each day", () => {
  const plan = buildPlan(feasible);
  assert.deepEqual(plan.allocations.map(a => [a.date, a.units, a.minutes]),
    [[thursday, 5, 50], [friday, 5, 50]]);
  assert.equal(plan.forecasts[0]?.finishDate, friday);
  assert.equal(plan.forecasts[0]?.remainingMinutes, 100);
  assert.equal(plan.firstTask?.taskId, "arrays");
});

test("40 + 40 leaves 20 minutes missing without moving the deadline", () => {
  const input = structuredClone(impossible);
  const plan = buildPlan(input);
  assert.deepEqual(plan.allocations.map(a => a.units), [4, 4]);
  assert.deepEqual(plan.forecasts[0], {
    goalId: "dsa", status: "shortfall", remainingMinutes: 100, shortfallMinutes: 20,
    finishDate: null, expectedFinish: null, daysAhead: null, risk: "insufficient-availability",
    recoveryOptions: [{ action: "add-time", minutes: 20 }]
  });
  assert.deepEqual(input, impossible);
});

test("leave stays empty and repeated plans do not mutate progress", () => {
  const input = { ...feasible, availability: { [thursday]: 0, [friday]: 50 } };
  const before = structuredClone(input);
  const plan = buildPlan(input);
  assert.deepEqual(plan.allocations.map(a => a.date), [friday]);
  assert.equal(plan.forecasts[0]?.shortfallMinutes, 50);
  assert.deepEqual(buildPlan(input), plan);
  assert.deepEqual(input, before);
});

test("two goals share a single budget and the earlier deadline goes first", () => {
  const plan = buildPlan(competing);
  assert.equal(plan.firstTask?.taskId, "sql");
  assert.deepEqual(plan.allocations.map(a => [a.date, a.taskId, a.minutes]),
    [[thursday, "sql", 20], [thursday, "arrays", 30], [friday, "arrays", 50]]);
  assert.equal(plan.forecasts.find(f => f.goalId === "dsa")?.shortfallMinutes, 20);
});

test("skip past and post-deadline capacity, use extra early slots if necessary", () => {
  const plan = buildPlan({ ...feasible, availability: {
    "2027-01-09": 200, [friday]: 15, "2027-01-06": 300, [thursday]: 90
  } });
  assert.deepEqual(plan.allocations.map(a => a.units), [9, 1]);
});

test("no capacity gives an explicit shortfall and no first task", () => {
  const plan = buildPlan({ ...feasible, availability: {} });
  assert.equal(plan.firstTask, null);
  assert.equal(plan.forecasts[0]?.shortfallMinutes, 100);
});

test("completed batches are never scheduled again", () => {
  const plan = buildPlan({ ...feasible, progress: [{ taskId: "arrays", completedUnits: 20 }] });
  assert.deepEqual(plan.allocations, []);
  assert.equal(plan.forecasts[0]?.status, "complete");
});

test("undated goals use the supplied horizon", () => {
  const plan = buildPlan({ ...feasible, goals: [{ ...feasible.goals[0]!, deadline: undefined }] });
  assert.equal(plan.forecasts[0]?.finishDate, friday);
});

test("reject malformed data and unsupported inputs", () => {
  assert.throws(() => buildPlan({ ...feasible, availability: { "2027-02-29": 30 } }), /Invalid study date/);
  assert.throws(() => buildPlan({ ...feasible, availability: { [friday]: -1 } }), /Availability/);
  assert.throws(() => buildPlan({ ...feasible, progress: [...feasible.progress, ...feasible.progress] }), /duplicate/);
  assert.throws(() => buildPlan({ ...feasible, progress: [{ taskId: "arrays", completedUnits: 21 }] }), /exceeds/);
  assert.throws(() => buildPlan({ ...competing, tasks: [
    competing.tasks[0]!, { ...competing.tasks[1]!, minutesPerUnit: 0 }
  ] }), /Minutes per unit/);
});

test("all pairs of 0–100 minutes conserve work and respect daily budgets", () => {
  for (let a = 0; a <= 100; a += 5) {
    for (let b = 0; b <= 100; b += 5) {
      const availability = { [thursday]: a, [friday]: b };
      const plan = buildPlan({ ...feasible, availability });
      const allocated = plan.allocations.reduce((sum, slot) => sum + slot.minutes, 0);
      assert.equal(allocated, Math.min(100, 10 * (Math.floor(a / 10) + Math.floor(b / 10))));
      assert.equal(allocated + plan.forecasts[0]!.shortfallMinutes, 100);
      for (const slot of plan.allocations) {
        assert.ok(slot.minutes <= (slot.date === thursday ? a : b));
      }
    }
  }
});
