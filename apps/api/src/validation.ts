import { BadRequestException } from "@nestjs/common";
import { z } from "zod";
import { goalKinds, priorities, type ValidationError } from "../../../packages/contracts/api";

const date = z.iso.date().refine(value => !value.startsWith("0000"), "Use a valid calendar date");
const minutes = z.int().min(0).max(1440);
const fields = z.strictObject({
  title: z.string().trim().min(1).max(160),
  kind: z.enum(goalKinds),
  priority: z.enum(priorities),
  deadline: date.nullable(),
  units: z.int().min(1).max(1_000_000),
  unit: z.string().trim().min(1).max(40),
  minutesPerUnit: z.int().min(1).max(1440),
  period: z.enum(["day", "week"]).nullable(),
});

export const goalSchema = fields.refine(
  g => (g.kind === "recurring") === (g.period !== null),
  { path: ["period"], message: "Only recurring goals require a daily or weekly period" }
);

export const patchSchema = fields.partial().extend({ archived: z.boolean().optional() })
  .refine(p => Object.keys(p).length > 0, "Supply at least one field");

export const availabilitySchema = z.strictObject({
  timeZone: z.string().trim().min(1).max(80).refine(value => {
    try {
      if (/^[+-]/.test(value)) return false;
      new Intl.DateTimeFormat("en", { timeZone: value });
      return true;
    } catch { return false; }
  }, "Enter a valid time zone, such as Asia/Kolkata"),
  cutoffHour: z.int().min(0).max(23),
  dailyMinutes: minutes,
  weekdayMinutes: minutes.nullable(),
  weekendMinutes: minutes.nullable(),
  overrides: z.array(z.strictObject({ date, minutes })).max(1000),
  leave: z.array(date).max(1000),
}).refine(a => {
  const dates = [...a.leave, ...a.overrides.map(o => o.date)];
  return new Set(dates).size === dates.length;
}, "Each date can have one exception or one day off");

export function validate<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input);
  if (parsed.success) return parsed.data;
  const issues = parsed.error.issues.map(i => ({ field: i.path.join("."), message: i.message }));
  throw new BadRequestException({ message: "Check the submitted fields", issues } satisfies ValidationError);
}
