import type { StudyDate } from "../../../contracts/planner.ts";

export function assertStudyDate(value: string): void {
  const date = new Date(value + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime())
      || date.toISOString().slice(0, 10) !== value) {
    throw new RangeError("Invalid study date: " + value);
  }
}

export function studyDateAt(instant: Date, timeZone: string, cutoffHour = 4): StudyDate {
  if (!Number.isInteger(cutoffHour) || cutoffHour < 0 || cutoffHour > 23) {
    throw new RangeError("Cutoff hour must be an integer from 0 to 23");
  }
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", hourCycle: "h23"
  }).formatToParts(instant);
  const { year, month, day, hour } = Object.fromEntries(parts.map(p => [p.type, p.value]));
  // Subtract a calendar day, not 24 elapsed hours across a DST change.
  const local = new Date(year + "-" + month + "-" + day + "T00:00:00Z");
  if (Number(hour) < cutoffHour) local.setUTCDate(local.getUTCDate() - 1);
  return local.toISOString().slice(0, 10);
}
