import test from "node:test";
import assert from "node:assert/strict";
import { budgets } from "../src/capacity.ts";
import { feasible, thursday, friday } from "../fixtures/scenarios.ts";

test("leave wins over overrides, reviews roll forward before the weekend buffer", () => {
  const { days, pendingReviewMinutes } = budgets({ ...feasible,
    calendar: { through: "2027-01-10", weekdayMinutes: 60, weekendMinutes: 100, leave: [thursday] },
    dueReviews: [{ taskId: "x", due: thursday, minutes: 70 }]
  });
  assert.deepEqual(days.map(d => [d.available, d.reviewMinutes, d.bufferMinutes]),
    [[0,0,0], [50,50,0], [100,20,8], [100,0,10]]);
  assert.equal(pendingReviewMinutes, 0);
});

test("net capacity stays unchanged, raw capacity supports custom buffers", () => {
  assert.equal(budgets(feasible).days[0]?.bufferMinutes, 0);
  const calendar = { through: friday, weekdayMinutes: 60, weekendMinutes: 0, bufferPercent: 20 };
  assert.equal(budgets({ ...feasible, calendar, availability: {} }).days[0]?.bufferMinutes, 12);
  assert.throws(() => budgets({ ...feasible, calendar: { ...calendar, bufferPercent: 101 } }));
});
