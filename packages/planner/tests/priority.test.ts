import test from "node:test";
import assert from "node:assert/strict";
import { explain, rankTasks, rankedOrder } from "../src/priority.ts";
import { competing, thursday, friday } from "../fixtures/scenarios.ts";

test("deadline then priority, with stable IDs for ties", () => {
  const goals = new Map(competing.goals.map(g => [g.id, { ...g }]));
  const tasks = [...competing.tasks];
  const ids = () => rankedOrder(tasks, rankTasks(tasks, goals, new Map())).map(t => t.id);
  goals.get("dbms")!.priority = "low";
  assert.deepEqual(ids(), ["sql","arrays"]);
  goals.get("dbms")!.deadline = friday;
  assert.deepEqual(ids(), ["arrays","sql"]);
  goals.get("dbms")!.priority = "medium";
  tasks.reverse();
  assert.deepEqual(ids(), ["arrays","sql"]);
});

test("prerequisite inherits urgent deadline across goals", () => {
  const [parent, child] = competing.tasks;
  const tasks = [parent!, { ...child!, prerequisiteIds: [parent!.id] }];
  const ranks = rankTasks(tasks, new Map(competing.goals.map(g => [g.id,g])), new Map([["sql",2]]));
  assert.equal(ranks.get("arrays")?.deadline, thursday);
  assert.equal(rankedOrder(tasks, ranks)[0]?.id, "arrays");
});

test("first choice favours a skipped task but prioritises a blocker", () => {
  const base = competing.tasks[0]!;
  const tasks = [base, { ...base, id: "z", skipCount: 3 }];
  const goals = new Map(competing.goals.map(g => [g.id,g]));
  const ranks = rankTasks(tasks, goals, new Map());
  assert.equal(rankedOrder(tasks, ranks)[0]?.id, "z");
  assert.match(explain(ranks.get("z")!), /skipped 3/);
  const chain = [...tasks, { ...base, id: "child", prerequisiteIds: ["arrays"] }];
  const updated = rankTasks(chain, goals, new Map([["child",1]]));
  assert.equal(rankedOrder(chain, updated)[0]?.id, "arrays");
  assert.match(explain(updated.get("arrays")!), /unlocks 1/);
});
