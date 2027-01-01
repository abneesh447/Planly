import type { Task } from "../../contracts/planner.ts";

/** Postorder puts each prerequisite before its dependents. */
export function dependencyOrder(tasks: ReadonlyMap<string, Task>) {
  const path = new Set<string>();
  const done = new Set<string>();
  const order: Task[] = [];
  function visit(id: string) {
    if (done.has(id)) return;
    const task = tasks.get(id);
    if (!task) throw new Error("Unknown prerequisite: " + id);
    if (path.has(id)) throw new Error("Dependency cycle: " + [...path, id].join(" -> "));
    path.add(id);
    for (const parent of task.prerequisiteIds ?? []) visit(parent);
    path.delete(id);
    done.add(id);
    order.push(task);
  }
  for (const id of tasks.keys()) visit(id);
  return order;
}
