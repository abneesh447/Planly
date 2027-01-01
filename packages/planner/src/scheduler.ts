import type { Plan, PlanInput } from "../../contracts/planner.ts";
import { assertStudyDate } from "./utils/date.ts";

function checkCount(value: number, label: string, minimum = 0) {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new RangeError(label + " must be a safe integer >= " + minimum);
  }
}

function indexById<T extends { id: string }>(rows: readonly T[]) {
  const index = new Map<string, T>();
  for (const row of rows) {
    if (!row.id || index.has(row.id)) throw new Error("Missing or duplicate ID: " + row.id);
    index.set(row.id, row);
  }
  return index;
}

/** Schedule equal-duration units within the supplied net capacity horizon. */
export function buildPlan(input: PlanInput): Plan {
  assertStudyDate(input.studyDate);
  const goals = indexById(input.goals);
  const tasks = indexById(input.tasks);
  for (const goal of goals.values()) {
    if (goal.deadline !== undefined) assertStudyDate(goal.deadline);
    if (goal.recurringTarget) throw new Error("Expand recurring targets before scheduling");
  }

  const duration = input.tasks[0]?.minutesPerUnit ?? 1;
  for (const task of tasks.values()) {
    if (!goals.has(task.goalId)) throw new Error("Unknown goal: " + task.goalId);
    checkCount(task.totalUnits, "Total units", 1);
    checkCount(task.minutesPerUnit, "Minutes per unit", 1);
    if (task.minutesPerUnit !== duration) throw new Error("Phase 1 requires equal unit durations");
    if (task.prerequisiteIds?.length) throw new Error("Prerequisites are not supported yet");
  }

  const completed = new Map<string, number>();
  for (const { taskId, completedUnits } of input.progress) {
    const task = tasks.get(taskId);
    if (!task || completed.has(taskId)) throw new Error("Unknown or duplicate progress: " + taskId);
    checkCount(completedUnits, "Completed units");
    if (completedUnits > task.totalUnits) throw new RangeError("Progress exceeds total units");
    completed.set(taskId, completedUnits);
  }

  const days = Object.keys(input.availability).sort().map(date => {
    assertStudyDate(date);
    const minutes = input.availability[date]!;
    checkCount(minutes, "Availability");
    return { date, slots: Math.floor(minutes / duration) };
  }).filter(day => day.date >= input.studyDate && day.slots > 0);

  const plan: Plan = { allocations: [], forecasts: [], firstTask: null };
  // Stable ties keep the caller's order. Undated goals use spare capacity last.
  const ordered = [...goals.values()].sort((a, b) => {
    const left = a.deadline ?? "~";
    const right = b.deadline ?? "~";
    return left < right ? -1 : left > right ? 1 : 0;
  });

  for (const goal of ordered) {
    const eligible = days.filter(day => !goal.deadline || day.date <= goal.deadline);
    let remainingMinutes = 0;
    let shortfallMinutes = 0;
    let finishDate: string | null = null;
    for (const task of tasks.values()) {
      if (task.goalId !== goal.id) continue;
      let unitsLeft = task.totalUnits - (completed.get(task.id) ?? 0);
      remainingMinutes += unitsLeft * duration;
      checkCount(remainingMinutes, "Remaining minutes");
      const open = eligible.filter(day => day.slots > 0);
      let futureSlots = open.reduce((sum, day) => sum + day.slots, 0);
      for (const [i, day] of open.entries()) {
        if (!unitsLeft) break;
        futureSlots -= day.slots;
        // Spread work evenly, but take extra today if later days are too small.
        const share = Math.ceil(unitsLeft / (open.length - i));
        const units = Math.min(day.slots, Math.max(share, unitsLeft - futureSlots));
        plan.allocations.push({ date: day.date, goalId: goal.id, taskId: task.id,
          units, minutes: units * duration });
        day.slots -= units;
        unitsLeft -= units;
        if (!finishDate || day.date > finishDate) finishDate = day.date;
      }
      shortfallMinutes += unitsLeft * duration;
    }
    plan.forecasts.push({
      goalId: goal.id, remainingMinutes, shortfallMinutes,
      finishDate: shortfallMinutes ? null : finishDate,
      status: shortfallMinutes ? "shortfall" : remainingMinutes ? "scheduled" : "complete",
      recoveryOptions: shortfallMinutes ? [{ action: "add-time", minutes: shortfallMinutes }] : []
    });
  }

  plan.allocations.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const first = plan.allocations[0];
  if (first) {
    plan.firstTask = { taskId: first.taskId, date: first.date,
      reason: goals.get(first.goalId)?.deadline ? "Earliest scheduled deadline" : "First available task" };
  }
  return plan;
}
