import type { PlanInput } from "../../contracts/planner.ts";

export const thursday = "2027-01-07";
export const friday = "2027-01-08";

// Eight completed by Tuesday and two on Wednesday. Progress is cumulative.
export const feasible: PlanInput = {
  studyDate: thursday,
  timeZone: "Asia/Kolkata",
  cutoffHour: 4,
  availability: { [thursday]: 50, [friday]: 50 },
  goals: [{ id: "dsa", title: "Finish 20 problems", priority: "medium", deadline: friday }],
  tasks: [{ id: "arrays", title: "Array problems", goalId: "dsa", totalUnits: 20, minutesPerUnit: 10 }],
  progress: [{ taskId: "arrays", completedUnits: 10 }]
};

export const impossible: PlanInput = {
  ...feasible,
  availability: { [thursday]: 40, [friday]: 40 }
};

export const competing: PlanInput = {
  ...feasible,
  goals: [...feasible.goals,
    { id: "dbms", title: "SQL quiz", priority: "high", deadline: thursday }],
  tasks: [...feasible.tasks,
    { id: "sql", title: "SQL questions", goalId: "dbms", totalUnits: 2, minutesPerUnit: 10 }]
};

export const activity = ([
  ["2026-12-28", 2], ["2026-12-29", 0], ["2026-12-30", 1],
  ["2026-12-31", 3], ["2027-01-01", 0], ["2027-01-02", 0],
  ["2027-01-03", 0], ["2027-01-04", 4], ["2027-01-05", 4], ["2027-01-06", 2]
] as const).map(([date, completedUnits]) => ({ date, completedUnits }));
