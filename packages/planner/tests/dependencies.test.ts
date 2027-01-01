import test from "node:test";
import assert from "node:assert/strict";
import { dependencyOrder } from "../src/dependencies.ts";
import { feasible } from "../fixtures/scenarios.ts";

test("shared prerequisites appear once before dependents", () => {
  const a = feasible.tasks[0]!;
  const b = { ...a, id: "b", prerequisiteIds: [a.id] };
  const c = { ...b, id: "c" };
  assert.deepEqual(dependencyOrder(new Map([[b.id,b],[c.id,c],[a.id,a]])), [a,b,c]);
  assert.throws(() => dependencyOrder(new Map([[b.id,b]])), /Unknown prerequisite: arrays/);
  const loop = { ...a, prerequisiteIds: ["b"] };
  assert.throws(() => dependencyOrder(new Map([[a.id,loop],[b.id,b]])), /arrays -> b -> arrays/);
});
