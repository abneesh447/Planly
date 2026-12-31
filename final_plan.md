# Planly

*Plan less. Do more. Stay on track.*

Planly is a proposed study planner that turns a goal into daily tasks, fits them around available study time, and revises the schedule when a day slips. Its first audience is students balancing coursework, coding practice, and personal projects.

**Status — Product proposal.** This README combines the proposals from Abneesh, Shreyash, and Shourya. The features below are planned. The source archive contains three proposals and no application code.

[Daily experience](#daily-experience) · [Scheduling rules](#scheduling-rules) · [Roadmap](#roadmap) · [MVP checklist](#mvp-checklist) · [Architecture](#architecture) · [Delivery plan](#delivery-plan)

## Daily experience

Start with one sentence.

> I want to finish 150 DSA problems in 90 days. I have an hour on weekdays and two hours on weekends.

Planly extracts the goal, deadline, and availability. The user reviews the assumptions, adjusts estimates if needed, and confirms the plan. Manual setup is always available.

The **Today** screen answers three questions at a glance.

| Question | Example answer |
| --- | --- |
| What should I do first? | Retry Two Sum II, 20 minutes. It blocked yesterday’s two-pointer practice. |
| Will I finish on time? | 96 of 150 problems complete. Estimated finish January 12, two days ahead. |
| What needs practice? | Binary search, 4 of the last 10 revision questions correct. |

The most important task appears first. The rest of the day sits below it. A student can start a focus session, mark a task done, record partial progress, flag a blocker, skip it, or move it. Weekly targets and detailed analytics stay one tap away.

### What happens after a missed session?

Suppose the weekly goal is 20 problems by Friday. By Tuesday evening, the student has finished eight. On Wednesday they solve two of the four planned problems. Each problem takes about 10 minutes.

| Day | Original target | Updated plan | Extra time needed |
| --- | ---: | ---: | ---: |
| Wednesday | 4 | 2 completed | — |
| Thursday | 4 | 5 planned | 10 min |
| Friday | 4 | 5 planned | 10 min |

If both days have room, Planly moves the work and shows a short update. If only 80 minutes remain, the student sees the trade-off before changing the plan.

> **Friday’s goal is at risk.** Ten problems need about 100 minutes. You have 80 minutes available. Add a 20-minute session or move two problems to next week.

If the student got stuck, Thursday’s first step might be to trace the pointers on a small example and retry the problem. The retry counts toward Thursday’s five when solved.

## Scheduling rules

1. **Respect capacity.** Subtract leave, unavailable hours, and reserved revision time before allocating new work. Start with a suggested 10–20% buffer and test that default against real completion data.
2. **Prioritise across goals.** Consider deadlines, priority, prerequisites, and the consequences of another delay. Pick one manageable first task using the *Eat That Frog* principle. Explain the choice and allow a swap.
3. **Keep the daily view simple.** Calculate weekly milestones in the background. Start with a single daily time budget and offer weekday, weekend, and date-specific overrides.
4. **Preserve progress.** Carry forward only unfinished work. Spread it over available days, protect days off, and avoid counting retries twice.
5. **Recalculate the forecast.** Compare remaining effort with available time before the deadline. Show the expected finish date, the change in days ahead or behind, and the smallest feasible recovery option.
6. **Keep the user in control.** Routine moves can happen automatically. Ask before extending a deadline, reducing scope, or increasing the time budget.
7. **Learn from actual work.** Adjust duration estimates as evidence accumulates. Keep manual corrections available. Use a configurable local day boundary, initially 4 AM, so late-night sessions count toward the intended day.

| Deadline status | What Planly shows |
| --- | --- |
| Ahead | Estimated finish date and days to spare |
| On track | Current pace is enough to meet the deadline |
| At risk | Remaining flexibility is low and a small delay could cause a miss |
| Behind | Projected delay, time shortfall, and a feasible recovery choice |

## Roadmap

### Phase 1 — Foundation and onboarding

- Add Google and email sign-in, a profile, time zone, day boundary, and theme preferences.
- Support plain-language and manual setup with an editable confirmation screen.
- Model quantity, time, topic, recurring, and project goals. Let users set priorities and manage multiple goals.
- Record default hours, date-specific changes, weekends, and planned leave.

**Ready when** a student can save two goals with different deadlines, edit their availability, and return to the same settings after signing in again.

### Phase 2 — Planning engine

- Break goals into milestones, weekly targets, daily tasks, and study sessions.
- Let AI suggest task breakdowns, durations, and dependencies. Keep every suggestion editable.
- Allocate time across goals using the scheduling rules. Reserve time for revision and show any capacity shortfall.

**Ready when** a generated schedule respects prerequisites, stays within the shared daily budget, and flags impossible deadlines.

### Phase 3 — Today and focus sessions

- Show one recommended first task, its estimated duration, and why it matters.
- Add focus sessions, completion, partial progress, stuck, skip, move, and swap actions.
- Show the remaining tasks, a ten-day activity strip, and goal progress. Prepare tomorrow’s first task at the end of the day.

**Ready when** a student can open Planly on a phone, start the first task, record a blocker, and resume without rebuilding the day.

### Phase 4 — Adaptive rescheduling and forecasts

- Replan after missed work, partial completion, leave, or changed availability.
- Show the forecast before and after a schedule change. Keep routine updates brief and surface risks early.
- Use past completion times to refine estimates. Offer recovery options with their time or scope costs.

**Ready when** the Wednesday example above works for both available and insufficient capacity, and repeating the recalculation creates no duplicate work.

### Phase 5 — Revision and retention

- Bring basic revision cards into the MVP. Expand them into recurring requests filtered by topic, difficulty, frequency, and completed material.
- Let students try a question before revealing the solution. Record **Got it**, **Partially**, or **Missed it**.
- Test initial review intervals of 1, 3, 7, 14, and 30 days. Bring missed questions back sooner and increase gaps after repeated success.
- Add a mistake notebook and topic accuracy. Show the number of attempts and wait for enough evidence before labelling a topic strong or shaky.

**Ready when** missed questions return sooner, completed topics remain available for practice, and revision fits within the daily budget.

### Phase 6 — Insights and weekly review

- Track study time, completion pace, estimated versus actual effort, topic accuracy, and frequently skipped work.
- Show a heatmap and current and best streaks in the profile. Keep missed days visible without making a streak reset the focus of Today.
- Summarise completed work, carryover, weak topics, and next week’s targets.

**Ready when** the weekly report reconciles with task history and the next plan includes unfinished work exactly once.

### Phase 7 — Coding platforms and problem sheets

- Support custom sheets, CSV import, topic filters, and revision from completed problems.
- Evaluate LeetCode, Codeforces, CodeChef, and GitHub separately for supported access, permissions, data quality, and reliability.
- Where supported, match accepted submissions to specific tasks and update progress once. Keep manual completion available.
- Show coding statistics in Insights, including ratings, problem counts, and activity where available.

**Ready when** supported integrations handle repeated syncs and disconnected accounts without losing or duplicating progress. Document unsupported capabilities.

### Phase 8 — Conversational planning and mobile access

- Preview changes from requests such as “I only have 30 minutes today” or “Pause backend study during exams.”
- Suggest realistic deadlines and smaller steps for recurring blockers.
- Add an installable web app, offline task access, and optional reminders. Evaluate a native app and home-screen widget based on demand.

**Ready when** students can preview and confirm major changes, and offline updates sync without duplicate completions.

## MVP checklist

The first release covers Phases 1–4 plus basic revision from Phase 5.

- [ ] Sign in and create goals manually or from a sentence.
- [ ] Set daily hours, weekend overrides, priorities, and leave.
- [ ] Generate a feasible plan across multiple goals or explain the shortfall.
- [ ] Show one recommended task and the remaining day on mobile and desktop.
- [ ] Record completed, partial, skipped, and blocked work.
- [ ] Replan missed days while preserving progress and days off.
- [ ] Show a finish forecast and actionable recovery options.
- [ ] Schedule basic revision cards and record recall outcomes.
- [ ] Show recent consistency and verify late-night activity attribution.

**Release test:** A student can create a goal, follow the plan for a week, miss a day, and understand exactly how to recover without manually rebuilding the schedule.

## Navigation

| Page | Purpose |
| --- | --- |
| Today | First task, daily queue, focus session, and deadline health |
| Goals | Goal setup, milestones, calendar, and weekly plan |
| Revision | Practice requests, recall cards, weak topics, and mistakes |
| Insights | Progress, weekly reviews, activity, and coding statistics |
| Profile | Availability, leave, preferences, streaks, and connected accounts |

## Architecture

**Use AI for interpretation and a deterministic scheduling engine for time allocation.** AI can propose a breakdown or explain a change. Application code validates the proposal, enforces capacity, preserves completed work, and calculates forecasts. Manual planning and rescheduling should remain usable when AI is unavailable.

| Component | Suggested technology |
| --- | --- |
| Web app | Next.js, TypeScript, Tailwind CSS, shadcn/ui |
| API and scheduler | Node.js, NestJS, independently tested scheduling module |
| Data | PostgreSQL and Prisma |
| Authentication | Auth.js or Supabase Auth |
| AI | LLM API with validated structured outputs |
| Background jobs | BullMQ and Redis when recurring jobs require them |
| Charts and testing | Recharts, Vitest, Playwright |
| Hosting | Vercel for the web app, Railway or Render for the API |

These are proposed choices. Confirm them before writing setup instructions.

### Scheduling tests to prioritise

- Two competing goals cannot spend the same available minutes.
- A full day of leave receives no new work or revision.
- Replanning twice with unchanged inputs produces the same schedule.
- Partial progress survives a missed day and a deadline change.
- A task completed at 1 AM belongs to the previous study day with the default cutoff.
- A task longer than any available session is split where possible or flagged for review.
- An impossible goal produces a quantified shortfall without silently changing the deadline.

## Delivery plan

Rough estimates assume three part-time contributors and sequential phases. Integration access, testing, and team availability may change the schedule.

| Phase | Estimated effort |
| --- | ---: |
| 1. Foundation and onboarding | 1–2 weeks |
| 2. Planning engine | 2–3 weeks |
| 3. Today and focus sessions | 1–2 weeks |
| 4. Adaptive rescheduling | 2–3 weeks |
| 5. Revision and retention | 2 weeks |
| 6. Insights and weekly review | 1–2 weeks |
| 7. Coding integrations | 2–4 weeks |
| 8. Conversational planning and mobile | 3–5 weeks |

**Estimated MVP:** 6–10 weeks if basic revision fits into the first four phases. **Full roadmap:** 14–23 weeks.

### Suggested ownership

| Contributor | Proposed focus |
| --- | --- |
| Abneesh | Backend, database, authentication, availability, and integrations |
| Shreyash | Frontend, daily experience, adaptive workload, and analytics |
| Shourya | Scheduling, prioritisation, milestones, and revision |
| Shared | Architecture, AI integration, tests, and user feedback |

These assignments are suggestions based on the proposals and remain open for team discussion.

## Original proposals

- [Abneesh](./READMEAbneesh.md) — Flexible scheduling, leave, coding profiles, and practice from completed sheets.
- [Shreyash](./READMEShreyash.md) — Minimal setup, daily focus, adaptive workload, and deadline forecasts.
- [Shourya](./shouryareadme.md) — High-impact first tasks, weekly milestones, recovery choices, and active recall.

## License

No license was included in the supplied archive. Abneesh’s proposal reserves all rights until a license is added.
