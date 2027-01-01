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
