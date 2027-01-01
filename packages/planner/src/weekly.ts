import type { Allocation, Budget, Week } from "../../contracts/planner.ts";

export function weekly(days: Budget[], allocations: Allocation[]): Week[] {
  const weeks = new Map<string, Week>();
  const byDate = new Map<string, Week>();
  for (const day of days) {
    const date = new Date(day.date);
    date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
    const monday = date.toISOString().slice(0,10);
    const week: Week = weeks.get(monday) ?? { monday, workMinutes: 0, reviewMinutes: 0, targets: [] };
    week.reviewMinutes += day.reviewMinutes;
    weeks.set(monday, week);
    byDate.set(day.date, week);
  }
  for (const allocation of allocations) {
    const week = byDate.get(allocation.date)!;
    week.workMinutes += allocation.minutes;
    let target = week.targets.find(t => t.goalId === allocation.goalId);
    if (!target) {
      target = { goalId: allocation.goalId, minutes: 0, units: 0 };
      week.targets.push(target);
    }
    target.minutes += allocation.minutes;
    target.units += allocation.units;
  }
  return [...weeks.values()];
}
