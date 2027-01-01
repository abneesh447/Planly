import { buildPlan } from "../src/index.ts";
import { feasible, impossible, competing, activity } from "./scenarios.ts";

console.log(JSON.stringify({
  feasible: buildPlan(feasible),
  impossible: buildPlan(impossible),
  competing: buildPlan(competing),
  activity
}, null, 2));
