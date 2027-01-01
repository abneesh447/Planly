import test from "node:test";
import assert from "node:assert/strict";
import {display,remaining} from "../lib/timer.ts";
test("timer is stable when paused and never counts below zero",()=>{
  const clock={start:5000,left:90000};
  assert.equal(display(remaining(clock,65000)),"00:30");
  assert.equal(display(remaining({...clock,start:null},65000)),"01:30");
  assert.equal(display(remaining(clock,105000)),"00:00");
});
