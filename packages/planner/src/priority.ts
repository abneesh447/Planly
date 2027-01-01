import type { Goal, Task } from "../../contracts/planner.ts";

const weights = { high: 3, medium: 2, low: 1 };
export interface Rank {
  deadline?: string;
  weight: number;
  unlocks: number;
  skips: number;
  difficulty: number;
  id: string;
}

export function compare(a: Rank, b: Rank) {
  const x = a.deadline ?? "~", y = b.deadline ?? "~";
  if (x !== y) return x < y ? -1 : 1;
  return b.weight - a.weight || b.unlocks - a.unlocks || b.skips - a.skips ||
    b.difficulty - a.difficulty || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function rankTasks(order: Task[], goals: Map<string, Goal>, remaining: Map<string, number>) {
  const ranks = new Map<string, Rank>();
  for (const task of order) {
    const goal = goals.get(task.goalId)!;
    ranks.set(task.id, { id: task.id, deadline: goal.deadline, weight: weights[goal.priority],
      unlocks: 0, skips: task.skipCount ?? 0,
      difficulty: task.difficulty === "hard" ? 2 : task.difficulty === "medium" ? 1 : 0 });
  }
  // Propagate urgency backwards so an undated prerequisite can inherit a deadline.
  for (const child of [...order].reverse()) {
    if (!remaining.get(child.id)) continue;
    const target = ranks.get(child.id)!;
    for (const id of new Set(child.prerequisiteIds)) {
      const parent = ranks.get(id)!;
      parent.unlocks++;
      if (target.deadline && (!parent.deadline || target.deadline < parent.deadline)) {
        parent.deadline = target.deadline;
      }
      parent.weight = Math.max(parent.weight, target.weight);
    }
  }
  return ranks;
}

// Visit the highest ranked outstanding task and release its entire prerequisite chain first.
export function rankedOrder(order: Task[], ranks: Map<string, Rank>) {
  const tasks = new Map(order.map(t => [t.id, t]));
  const sorted = order.slice().sort((a,b) => compare(ranks.get(a.id)!, ranks.get(b.id)!));
  const result = new Set<Task>();
  function add(t: Task) {
    if (result.has(t)) return;
    for (const id of t.prerequisiteIds ?? []) add(tasks.get(id)!);
    result.add(t);
  }
  sorted.forEach(add);
  return [...result];
}

export function explain(rank: Rank) {
  const reasons = [rank.weight === 3 ? "High priority" : rank.weight === 2 ? "Medium priority" : "Low priority"];
  if (rank.deadline) reasons.push("needed by " + rank.deadline);
  if (rank.unlocks) reasons.push("unlocks " + rank.unlocks + (rank.unlocks === 1 ? " dependent task" : " dependent tasks"));
  if (rank.skips) reasons.push("skipped " + rank.skips + (rank.skips === 1 ? " time" : " times"));
  if (rank.difficulty === 2) reasons.push("challenging task");
  return reasons.join(", ");
}
