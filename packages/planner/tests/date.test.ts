import test from "node:test";
import assert from "node:assert/strict";
import { studyDateAt } from "../src/utils/date.ts";

test("Kolkata switches study days at 04:00 local time across New Year", () => {
  const zone = "Asia/Kolkata";
  assert.equal(studyDateAt(new Date("2026-12-31T22:29Z"), zone), "2026-12-31");
  assert.equal(studyDateAt(new Date("2026-12-31T22:30Z"), zone), "2027-01-01");
});

test("uses the calendar date during a daylight saving transition", () => {
  assert.equal(studyDateAt(new Date("2026-03-08T08:00Z"), "America/New_York"), "2026-03-08");
});

test("custom midnight cutoff and invalid values", () => {
  const midnight = new Date("2024-03-01T00:00Z");
  assert.equal(studyDateAt(midnight, "UTC"), "2024-02-29");
  assert.equal(studyDateAt(midnight, "UTC", 0), "2024-03-01");
  assert.throws(() => studyDateAt(midnight, "UTC", 24), RangeError);
  assert.throws(() => studyDateAt(midnight, "Invalid/Zone"), RangeError);
});
