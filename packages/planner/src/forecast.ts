import type { Goal, Plan, Task } from "../../contracts/planner.ts";
import { place } from "./sessions.ts";

/**
 * Add overflow only to unused time after each deadline. Never move committed
 * sessions, spend the same slot twice, or invent capacity outside the horizon.
 */
export function project(plan: Plan, goals: Map<string, Goal>, ordered: Task[], finished: Map<string, string>) {
  const spare = plan.days.map(day => ({ ...day }));
  const projected = new Map(finished);
  const missing = new Map(plan.issues.map(issue => [issue.taskId, issue.missingMinutes]));
  for (const task of ordered) {
    const minutes = missing.get(task.id);
    if (!minutes) continue;
    const parents = task.prerequisiteIds ?? [];
    if (parents.some(id => !projected.has(id))) continue;
    const deadline = goals.get(task.goalId)!.deadline;
    const eligible = spare.filter(day => (!deadline || day.date > deadline)
      && parents.every(id => projected.get(id)! <= day.date));
    const result = place(task, minutes, eligible, false, true);
    if (!result.left) projected.set(task.id, result.allocations.at(-1)!.date);
  }

  const reserved = new Map(plan.days.map(d => [d.date, d.available - d.reviewMinutes - d.bufferMinutes]));
  const touched = new Set<string>();
  for (const session of plan.allocations) {
    const left = reserved.get(session.date)! - session.minutes;
    if (left < 0) touched.add(session.goalId);
    reserved.set(session.date, left);
  }
  for (const forecast of plan.forecasts) {
    if (forecast.status === "complete") continue;
    const goal = goals.get(forecast.goalId)!;
    const tasks = ordered.filter(task => task.goalId === goal.id);
    const dates = tasks.map(task => projected.get(task.id));
    if (dates.includes(undefined)) {
      forecast.risk = "insufficient-availability";
      continue;
    }
    const finish = dates.sort().at(-1)!;
    forecast.expectedFinish = finish;
    if (!goal.deadline) {
      forecast.risk = "undated";
      continue;
    }
    const delta = (Date.parse(goal.deadline) - Date.parse(finish)) / 86400000;
    forecast.daysAhead = delta;
    if (delta < 0) forecast.risk = "behind";
    else if (touched.has(goal.id)) forecast.risk = "at-risk";
    else forecast.risk = delta > 0 ? "ahead" : "on-track";
  }
}
