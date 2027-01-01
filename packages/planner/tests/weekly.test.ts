import test from "node:test";
import assert from "node:assert/strict";
import { buildPlan } from "../src/index.ts";
import { competing, feasible, friday } from "../fixtures/scenarios.ts";

test("weekly targets reconcile mixed durations and reviews across Monday", () => {
  const plan = buildPlan({ ...competing,
    availability: {}, calendar: { through: "2027-01-11", weekdayMinutes: 60, weekendMinutes: 60 },
    goals: competing.goals.map(g => ({ ...g, deadline: "2027-01-11" })),
    tasks: [competing.tasks[0]!, { ...competing.tasks[1]!, minutesPerUnit: 25 }],
    dueReviews: [{ taskId: "r", minutes: 15, due: friday }]
  });
  assert.deepEqual(plan.weeks.map(w => w.monday), ["2027-01-04","2027-01-11"]);
  assert.equal(plan.weeks[0]?.reviewMinutes, 15);
  assert.equal(plan.weeks.reduce((n,w) => n+w.workMinutes,0), 150);
  for (const d of plan.days) {
    assert.ok(d.workMinutes + d.reviewMinutes <= d.available);
    assert.equal(d.workMinutes, plan.allocations.filter(a => a.date === d.date).reduce((n,a) => n+a.minutes,0));
  }
  for (const w of plan.weeks) assert.equal(w.workMinutes, w.targets.reduce((n,t) => n+t.minutes,0));
});

test("block dependent until prerequisite finishes, including within a day", () => {
  const parent = { ...feasible.tasks[0]!, id: "intro", totalUnits: 1, minutesPerUnit: 60 };
  const child = { ...feasible.tasks[0]!, prerequisiteIds: ["intro"] };
  const blocked = buildPlan({ ...feasible, tasks: [child,parent] });
  assert.deepEqual(blocked.issues.map(i => i.reason), ["cannot-fit","blocked"]);
  const plan = buildPlan({ ...feasible, tasks: [child, { ...parent, splittable: true }] });
  assert.deepEqual(plan.allocations.map(a => a.taskId), ["intro","intro","arrays"]);
  assert.equal(plan.allocations.at(-1)?.date, friday);
});

test("keep a full day available when shorter units would fragment both days", () => {
  const base = feasible.tasks[0]!;
  const plan = buildPlan({ ...feasible, progress: [], tasks: [
    { ...base, totalUnits: 2, minutesPerUnit: 25 },
    { ...base, id: "long", totalUnits: 1, minutesPerUnit: 50 }
  ] });
  assert.deepEqual(plan.issues, []);
  assert.deepEqual(plan.allocations.map(a => a.units), [2,1]);
  assert.deepEqual(plan.days.map(d => d.workMinutes), [50,50]);
});
