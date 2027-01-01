# Planly planner · Phase 2 review

Run from the repository root with Node 22.18+ or a current Node 24+ release and npm. No database, login or AI key is needed.

```powershell
cd packages/planner
npm ci
npm run typecheck
npm test
npm run demo
```

The package uses Node's built-in TypeScript support. Its local lockfile keeps installation independent until the team workspace is ready.

## Review checklist

| Task | Implemented on this branch | Where to review |
| --- | --- | --- |
| 01 | Standalone setup | package.json and tsconfig.json |
| 02 | Input and output types | [Planner contract](../contracts/planner.ts) |
| 03 | Sample goals and ten study days | [Fixtures](fixtures/scenarios.ts) |
| 04 | Local study day with a configurable cutoff | [Date helper](src/utils/date.ts) |
| 05 | Deterministic equal-duration scheduler | [Scheduler](src/scheduler.ts) |
| 06 | Date and scheduling tests | [Tests](tests/) |
| 07 | Raw calendars, net minutes and review reservations | [Capacity](src/capacity.ts) |
| 08 | Mixed durations and split sessions | [Sessions](src/sessions.ts) |
| 09 | Prerequisite ordering and cycle checks | [Dependencies](src/dependencies.ts) |
| 10 | Multi-goal ordering | [Priority](src/priority.ts) |
| 11 | First task and selection reason | [Ranking and explanation](src/priority.ts) |
| 12 | Daily allocations and Monday-based weekly targets | [Weekly totals](src/weekly.ts) |
| 13 | Deadline shortfalls and finish projections | [Forecast](src/forecast.ts) |

## Phase 2 demo

Read `calendarPlan` first. On Thursday, 70 minutes cover 15 minutes of reviews, two SQL problems, a prerequisite split into 15 and 10 minutes, and one array problem. Friday fits six more problems. The remaining 30 minutes project to Sunday because Saturday is leave. The Friday deadline stays unchanged.

## Phase 1 regression examples

Ten of twenty array problems are already done. Each remaining problem takes ten minutes.

| Scenario | Thursday | Friday | Remaining shortfall |
| --- | --- | --- | --- |
| Feasible | 5 array problems | 5 array problems | 0 min |
| Impossible | 4 array problems | 4 array problems | 20 min |
| Competing | 2 SQL and 3 array problems | 5 array problems | 20 min for arrays |

## Integration notes

- Import `buildPlan` and `studyDateAt` from [the package entry point](src/index.ts). Derive the local study date with `studyDateAt(instant, timeZone, cutoffHour)` and pass it explicitly to `buildPlan`.
- Supply one cumulative progress record per task with any completed units. Omitted progress means zero.

### Availability modes

- Without `calendar`, availability is already net of review and buffer. Only listed dates can be used.
- With `calendar`, pass raw weekday and weekend minutes and an inclusive end date. Availability entries override individual days. Leave wins. Reviews reserve time first and overdue minutes roll forward. The default buffer is 10% of the remaining time, rounded down. Dated work can use that reserve when needed.
- The caller supplies a finite horizon. Include days after the deadline to estimate a late finish. Forecasts use spare time without moving saved deadlines or counting those projections in weekly targets.

### Scheduling decisions

- Pass one-off batches. Expand recurring goals upstream. A task is indivisible per unit unless `splittable` is true. Session limits can split a unit into segments. Only the segment completing the unit receives credit.
- Earlier deadlines win, then higher priority, more dependent tasks, more skips, higher difficulty and finally ascending ID. Prerequisites inherit urgency and are scheduled before their dependents. A completed prerequisite requires no new time.
- Work spreads across eligible dates. If a long session cannot fit, the planner tries a compact schedule and uses it only if shortfalls improve without making another goal worse. This heuristic cannot guarantee the optimal packing of every combination.
- Weekly targets count work separately from review minutes. `issues` identifies blocked tasks, units that cannot fit and capacity shortfalls. Shortfall minutes measure unscheduled work, not necessarily the minimum extra time needed to rearrange sessions.
- `finishDate` is the scheduled completion. `expectedFinish` may include late work. Positive `daysAhead` means early, negative means late. Spending buffer flags an otherwise feasible goal as at risk. A missing projection reports insufficient availability when the horizon cannot establish a finish.

## Phase 6 · Weekly metrics

Run `npm run week` here to print the report from [the seven-day fixture](fixtures/week.ts). The [assertions](tests/metrics.test.ts) can be used by Abneesh to verify the weekly endpoint and Shreyash to check Insights.

- Import `weeklyMetrics(start, events)` and the `MetricEvent` and `WeeklyMetrics` types from the planner entry point. Resolve timestamped events with `studyDateAt(instant, timeZone, cutoffHour)` before aggregating. The window includes start and the six following local study dates. Keep same-day events in chronological order.
- Supply a stable event ID across retries and a stable session ID across rescheduling. Each recurring occurrence needs its own session ID. The first plan event for each session sets the baseline. A second assignment within the same window does not add more planned time.
- Send incremental minutes for partial work and the final increment for done. Use null when no final time was recorded. Only include a comparison when the actual total for the full session is known. Mean absolute error compares those pairs, including time logged before the window if the session began earlier.
- Completion percentage covers planned sessions only. Unplanned completions still count toward pace. Carryover excludes explicitly deferred sessions. An active day contains logged effort, a completion or a scheduled review. A skip by itself does not count.
- Forecast change compares the first and last observations per goal. Positive days mean later, negative days mean earlier. Missing estimates or a single observation give null. Supply scheduled review attempts only for weekly mastery. Notebook retries do not affect accuracy.

| Seven-day fixture, 4–10 January 2027 | Expected |
| --- | --- |
| Planned / completed / unfinished | 5 / 3 / 2 |
| Active days / completion | 6 / 60% |
| Planned minutes / explicitly logged minutes | 150 / 50 |
| Completed without final duration | 1 |
| Timed pairs / mean absolute error | 2 / 5 minutes |
| Skip events / distinct skipped sessions | 3 / 2 |
| Forecast | 2 days later |
| French / Geography recall | 2 of 3 / 0 of 1 |
