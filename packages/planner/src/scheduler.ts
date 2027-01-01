import type { Plan, PlanInput } from "../../contracts/planner.ts";
import { assertStudyDate } from "./utils/date.ts";
import { project } from "./forecast.ts";
import { budgets } from "./capacity.ts";
import { dependencyOrder } from "./dependencies.ts";
import { explain, rankTasks, rankedOrder } from "./priority.ts";
import { place } from "./sessions.ts";
import { weekly } from "./weekly.ts";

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

/** Allocate tasks against a private copy of the shared daily budget. */
export function buildPlan(input: PlanInput): Plan {
  const spread = schedule(input, false);
  if (input.tasks.length < 2 || !spread.issues.length) return spread;

  // Even distribution can fragment time needed by a longer unsplittable unit.
  // Keep a compact alternative only when it improves at least one goal
  // without increasing any other goal's missing work.
  const compact = schedule(input, true);
  const changes = compact.forecasts.map((f, i) =>
    f.shortfallMinutes - spread.forecasts[i]!.shortfallMinutes);
  return changes.every(n => n <= 0) && changes.some(n => n < 0) ? compact : spread;
}

function schedule(input: PlanInput, compact: boolean): Plan {
  const goals = indexById(input.goals);
  const tasks = indexById(input.tasks);
  for (const goal of goals.values()) {
    if (goal.deadline !== undefined) assertStudyDate(goal.deadline);
    if (goal.recurringTarget) throw new Error("Expand recurring targets before scheduling");
  }

  for (const task of tasks.values()) {
    if (!goals.has(task.goalId)) throw new Error("Unknown goal: " + task.goalId);
    checkCount(task.totalUnits, "Total units", 1);
    checkCount(task.minutesPerUnit, "Minutes per unit", 1);
    checkCount(task.skipCount ?? 0, "Skip count");
  }

  const completed = new Map<string, number>();
  for (const { taskId, completedUnits } of input.progress) {
    const task = tasks.get(taskId);
    if (!task || completed.has(taskId)) throw new Error("Unknown or duplicate progress: " + taskId);
    checkCount(completedUnits, "Completed units");
    if (completedUnits > task.totalUnits) throw new RangeError("Progress exceeds total units");
    completed.set(taskId, completedUnits);
  }

  const remaining = new Map<string, number>();
  const plan: Plan = { ...budgets(input), allocations: [], forecasts: [], firstTask: null,
    weeks: [], issues: [] };
  const forecasts = new Map<string, Plan["forecasts"][number]>();
  for (const goalId of goals.keys()) {
    forecasts.set(goalId, { goalId, remainingMinutes: 0, shortfallMinutes: 0, finishDate: null,
      status: "complete", expectedFinish: null, daysAhead: null, risk: "complete", recoveryOptions: [] });
  }
  for (const task of tasks.values()) {
    const units = task.totalUnits - (completed.get(task.id) ?? 0);
    remaining.set(task.id, units);
    const forecast = forecasts.get(task.goalId)!;
    forecast.remainingMinutes += units * task.minutesPerUnit;
    checkCount(forecast.remainingMinutes, "Remaining minutes");
  }

  const order = dependencyOrder(tasks);
  const ranks = rankTasks(order, goals, remaining);
  const finished = new Map<string, string>();
  const ordered = rankedOrder(order, ranks);
  for (const task of ordered) {
    const units = remaining.get(task.id)!;
    if (!units) {
      finished.set(task.id, input.studyDate);
      continue;
    }
    const forecast = forecasts.get(task.goalId)!;
    const parents = task.prerequisiteIds ?? [];
    if (parents.some(id => !finished.has(id))) {
      const missingMinutes = units * task.minutesPerUnit;
      forecast.shortfallMinutes += missingMinutes;
      plan.issues.push({ taskId: task.id, reason: "blocked", missingMinutes });
      continue;
    }
    const start = parents.reduce((date, id) => finished.get(id)! > date ? finished.get(id)! : date, input.studyDate);
    const rank = ranks.get(task.id)!;
    const deadline = goals.get(task.goalId)!.deadline;
    const eligible = plan.days.filter(d => d.date >= start && (!deadline || d.date <= deadline));
    const { allocations, left } = place(task, units * task.minutesPerUnit, eligible, !!rank.deadline, compact || rank.unlocks > 0);
    for (const allocation of allocations) plan.allocations.push(allocation);
    if (left) {
      forecast.shortfallMinutes += left;
      const cannotFit = !task.splittable && (task.minutesPerUnit > (task.maxSessionMinutes ?? 1440)
        || (eligible.length > 0 && eligible.every(d => d.available - d.reviewMinutes < task.minutesPerUnit)));
      plan.issues.push({ taskId: task.id, reason: cannotFit ? "cannot-fit" : "capacity", missingMinutes: left });
    } else {
      const date = allocations.at(-1)!.date;
      finished.set(task.id, date);
      if (!forecast.finishDate || date > forecast.finishDate) forecast.finishDate = date;
    }
  }
  for (const forecast of forecasts.values()) {
    if (forecast.shortfallMinutes) {
      forecast.finishDate = null;
      forecast.status = "shortfall";
      const structural = plan.issues.some(issue => tasks.get(issue.taskId)!.goalId === forecast.goalId
        && issue.reason !== "capacity");
      if (!structural) forecast.recoveryOptions.push({ action: "add-time", minutes: forecast.shortfallMinutes });
    } else if (forecast.remainingMinutes) forecast.status = "scheduled";
    plan.forecasts.push(forecast);
  }
  // Stable sort preserves prerequisite order for sessions on the same day.
  plan.allocations.sort((a,b) => a.date.localeCompare(b.date));
  plan.weeks = weekly(plan.days, plan.allocations);
  const first = plan.allocations[0];
  if (first) plan.firstTask = { taskId: first.taskId, date: first.date, reason: explain(ranks.get(first.taskId)!) };
  project(plan, goals, ordered, finished);
  return plan;
}
