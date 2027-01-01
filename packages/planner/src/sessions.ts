import type { Allocation, Budget, Task } from "../../contracts/planner.ts";

export function room(day: Budget, allowBuffer: boolean) {
  return Math.max(0, day.available - day.reviewMinutes - day.workMinutes
    - (allowBuffer ? 0 : day.bufferMinutes));
}

/** Place one batch in chronological order. Only credit finished units. */
export function place(task: Task, remainingMinutes: number, days: Budget[], allowBuffer: boolean, frontload = false) {
  const size = task.minutesPerUnit;
  const limit = task.maxSessionMinutes ?? 1440;
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError("Invalid session length");
  const step = task.splittable ? 1 : size;
  const chunk = Math.floor(limit / step) * step;
  const allocations: Allocation[] = [];
  let left = remainingMinutes;
  if (!chunk) return { allocations, left };
  const slots = (buffer: boolean) => days.map(day => Math.floor(room(day, buffer) / step));
  let capacity = slots(false);
  if (allowBuffer && capacity.reduce((a,b) => a+b, 0) * step < left) capacity = slots(true);
  let future = capacity.reduce((a,b) => a+b, 0);
  let count = capacity.filter(n => n > 0).length;
  for (const [i, day] of days.entries()) {
    const available = capacity[i]!;
    if (!available || !left) continue;
    future -= available;
    const share = frontload ? left / step : Math.ceil(left / step / count);
    count--;
    let today = Math.min(available, Math.max(share, left / step - future)) * step;
    while (today > 0) {
      const minutes = Math.min(chunk, today);
      const finished = Math.ceil(left / size) - Math.ceil((left - minutes) / size);
      allocations.push({ date: day.date, goalId: task.goalId, taskId: task.id,
        units: finished, minutes });
      day.workMinutes += minutes;
      day.bufferUsed = Math.max(0, day.workMinutes + day.reviewMinutes + day.bufferMinutes - day.available);
      left -= minutes;
      today -= minutes;
    }
  }
  return { allocations, left };
}
