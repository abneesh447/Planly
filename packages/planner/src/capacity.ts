import type { PlanInput, Budget } from "../../contracts/planner.ts";
import { assertStudyDate } from "./utils/date.ts";

function valid(n: number, max = 1440) {
  if (!Number.isInteger(n) || n < 0 || n > max) throw new RangeError("Availability or reservation outside range");
  return n;
}

export function budgets(input: PlanInput) {
  const { calendar, availability, studyDate } = input;
  assertStudyDate(studyDate);
  for (const [date, value] of Object.entries(availability)) {
    assertStudyDate(date);
    valid(value);
  }
  const leave = new Set(calendar?.leave);
  leave.forEach(assertStudyDate);
  const dates = new Map<string, number>();
  if (calendar) {
    assertStudyDate(calendar.through);
    if (calendar.through < studyDate) throw new RangeError("Calendar ends before study date");
    valid(calendar.weekdayMinutes);
    valid(calendar.weekendMinutes);
    const cursor = new Date(studyDate);
    for (let date = studyDate; ; date = cursor.toISOString().slice(0, 10)) {
      const weekend = [0, 6].includes(cursor.getUTCDay());
      const normal = weekend ? calendar.weekendMinutes : calendar.weekdayMinutes;
      dates.set(date, leave.has(date) ? 0 : availability[date] ?? normal);
      if (date === calendar.through) break;
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  } else {
    for (const date of Object.keys(availability).sort()) {
      if (date >= studyDate) dates.set(date, availability[date]!);
    }
  }
  // Net inputs have already reserved review time and buffer upstream.
  const percent = calendar ? valid(calendar.bufferPercent ?? 10, 100) : 0;
  const reviews = calendar ? [...(input.dueReviews ?? [])] : [];
  for (const review of reviews) {
    assertStudyDate(review.due);
    valid(review.minutes);
  }
  reviews.sort((a, b) => a.due.localeCompare(b.due));
  let pending = 0, i = 0;
  const days: Budget[] = [];
  for (const [date, available] of dates) {
    while (reviews[i] && reviews[i]!.due <= date) pending += reviews[i++]!.minutes;
    const reviewMinutes = Math.min(pending, available);
    pending -= reviewMinutes;
    const bufferMinutes = Math.floor((available - reviewMinutes) * percent / 100);
    days.push({ date, available, reviewMinutes, bufferMinutes, bufferUsed: 0, workMinutes: 0 });
  }
  return { days, pendingReviewMinutes: pending };
}
