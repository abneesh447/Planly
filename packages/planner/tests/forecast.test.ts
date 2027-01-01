import test from "node:test";
import assert from "node:assert/strict";
import { buildPlan } from "../src/index.ts";
import { feasible, impossible, thursday, friday } from "../fixtures/scenarios.ts";

test("late forecast uses only supplied spare minutes and leaves the plan unchanged", () => {
  const saturday = "2027-01-09";
  const plan = buildPlan({ ...impossible, availability: { ...impossible.availability, [saturday]: 20 } });
  const f = plan.forecasts[0]!;
  assert.equal(f.expectedFinish, saturday);
  assert.equal(f.daysAhead, -1);
  assert.equal(f.risk, "behind");
  assert.equal(f.shortfallMinutes, 20);
  assert.equal(plan.days.at(-1)?.workMinutes, 0);
  assert.equal(plan.allocations.length, 2);
});

test("early, on-time, undated and insufficient projections", () => {
  const early = buildPlan({ ...feasible, availability: { [thursday]: 100 } }).forecasts[0]!;
  assert.equal(early.daysAhead, 1);
  assert.equal(early.risk, "ahead");
  assert.equal(buildPlan(feasible).forecasts[0]?.risk, "on-track");
  assert.equal(buildPlan(impossible).forecasts[0]?.risk, "insufficient-availability");
  const undated = { ...feasible.goals[0]!, deadline: undefined };
  assert.equal(buildPlan({ ...feasible, goals: [undated] }).forecasts[0]?.risk, "undated");
});

test("a deadline that requires buffer time is at risk", () => {
  const calendar = { through: friday, weekdayMinutes: 50, weekendMinutes: 0 };
  const plan = buildPlan({ ...feasible, calendar });
  assert.equal(plan.forecasts[0]?.risk, "at-risk");
  assert.deepEqual(plan.days.map(d => d.bufferUsed), [5,5]);
});

test("two late goals cannot claim the same spare time", () => {
  const plan = buildPlan({ ...impossible, availability: { "2027-01-09": 100 },
    goals: [...feasible.goals, { ...feasible.goals[0]!, id: "other" }],
    tasks: [...feasible.tasks, { ...feasible.tasks[0]!, id: "z", goalId: "other", totalUnits: 10 }]
  });
  assert.deepEqual(plan.forecasts.map(f => f.risk), ["behind","insufficient-availability"]);
});

test("buffer risk belongs only to the goal spending it", () => {
  const plan = buildPlan({ ...feasible, availability: {}, progress: [],
    calendar: { through: thursday, weekdayMinutes: 50, weekendMinutes: 0 },
    goals: ["a","b"].map(id => ({ ...feasible.goals[0]!, id, deadline: thursday })),
    tasks: ["a","b"].map(id => ({ ...feasible.tasks[0]!, id, goalId: id, totalUnits: id === "a" ? 2 : 3 }))
  });
  assert.deepEqual(plan.forecasts.map(f => f.risk), ["on-track","at-risk"]);
});
