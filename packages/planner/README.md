# Planly planner · Phase 1 review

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

## Demo results

Ten of twenty array problems are already done. Each remaining problem takes ten minutes.

| Scenario | Thursday | Friday | Remaining shortfall |
| --- | --- | --- | --- |
| Feasible | 5 array problems | 5 array problems | 0 min |
| Impossible | 4 array problems | 4 array problems | 20 min |
| Competing | 2 SQL and 3 array problems | 5 array problems | 20 min for arrays |

## Integration notes

- Import `buildPlan` and `studyDateAt` from [the package entry point](src/index.ts). Derive the local study date with `studyDateAt(instant, timeZone, cutoffHour)` and pass it explicitly to `buildPlan`.
- Supply one cumulative progress record per task with any completed units. Omitted progress means zero. Use net available minutes per date, excluding other commitments and reviews. Missing days have no capacity.
- The scheduler fills whole units, earliest deadline first, then input order for ties. Undated goals use the remaining horizon. The first recommendation can fall on a future day. A null finish date means completed or insufficient capacity, as indicated by status.
- A shortfall counts unscheduled work minutes. Additional time must fit whole units. The planner never changes a deadline or stores progress.
- Phase 1 rejects mixed durations, unexpanded recurrence and dependencies. Priority, difficulty and due review metadata are reserved for later phases. Automatic buffer calculation, weighted prioritisation, rich forecasts and UI are outside this review.
