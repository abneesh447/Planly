import { buildPlan } from "../src/index.ts";
import { feasible, impossible, competing, activity } from "./scenarios.ts";

const calendarPlan = buildPlan({
  ...competing,
  availability: { "2027-01-07": 70 },
  calendar: {
    through: "2027-01-10", weekdayMinutes: 60, weekendMinutes: 90,
    leave: ["2027-01-09"]
  },
  dueReviews: [{ taskId: "old-review", due: "2027-01-07", minutes: 15 }],
  tasks: [
    { ...competing.tasks[0]!, prerequisiteIds: ["intro"] },
    { ...competing.tasks[1]!, skipCount: 2 },
    { id: "intro", title: "Study worked example", goalId: "dsa", totalUnits: 1,
      minutesPerUnit: 25, splittable: true, maxSessionMinutes: 15 }
  ]
});

console.log(JSON.stringify({
  calendarPlan,
  feasible: buildPlan(feasible),
  impossible: buildPlan(impossible),
  competing: buildPlan(competing),
  activity
}, null, 2));
