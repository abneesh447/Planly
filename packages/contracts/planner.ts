/** Local calendar date in YYYY-MM-DD format. All durations are whole minutes. */
export type StudyDate = string;

export interface Goal {
  id: string;
  title: string;
  priority: "low" | "medium" | "high";
  deadline?: StudyDate;
  recurringTarget?: { units: number; period: "day" | "week" };
}

/** A batch of identical units, e.g. 20 problems at 10 minutes each. */
export interface Task {
  id: string;
  goalId: string;
  title: string;
  difficulty?: "easy" | "medium" | "hard";
  prerequisiteIds?: readonly string[];
  totalUnits: number;
  minutesPerUnit: number;
}

export interface Progress {
  taskId: string;
  completedUnits: number;
}

export interface PlanInput {
  studyDate: StudyDate;
  timeZone: string;
  cutoffHour?: number;
  /** Net minutes available for new work after all other commitments. */
  availability: Readonly<Record<StudyDate, number>>;
  goals: readonly Goal[];
  tasks: readonly Task[];
  progress: readonly Progress[];
  dueReviews?: readonly { taskId: string; due: StudyDate; minutes: number }[];
}

export interface Allocation {
  date: StudyDate;
  taskId: string;
  goalId: string;
  units: number;
  minutes: number;
}

export interface Forecast {
  goalId: string;
  remainingMinutes: number;
  shortfallMinutes: number;
  finishDate: StudyDate | null;
  status: "complete" | "scheduled" | "shortfall";
  recoveryOptions: { action: "add-time"; minutes: number }[];
}

export interface Plan {
  allocations: Allocation[];
  firstTask: { taskId: string; date: StudyDate; reason: string } | null;
  forecasts: Forecast[];
}
