/** Phase 1 JSON. Dates are local YYYY-MM-DD strings. All durations are whole minutes. */
export const goalKinds = ["quantity", "time", "topic", "recurring", "project"] as const;
export const priorities = ["low", "medium", "high"] as const;

export interface GoalDraft {
  title: string;
  kind: typeof goalKinds[number];
  priority: typeof priorities[number];
  deadline: string | null;
  units: number;
  unit: string;
  minutesPerUnit: number;
  /** Required for recurring goals. Null for all other kinds. */
  period: "day" | "week" | null;
}

export interface SavedGoal extends GoalDraft {
  id: string;
  archived: boolean;
}

export type GoalPatch = Partial<GoalDraft & { archived: boolean }>;

export interface Availability {
  timeZone: string;
  cutoffHour: number;
  dailyMinutes: number;
  /** Null inherits the daily default. Zero means unavailable. */
  weekdayMinutes: number | null;
  weekendMinutes: number | null;
  overrides: { date: string; minutes: number }[];
  leave: string[];
}

export interface ValidationError {
  message: string;
  issues: { field: string; message: string }[];
}
