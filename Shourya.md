# Planly · Shourya’s task list

**Your responsibility is deciding what the student should do next.** Build the scheduling and revision logic, then connect it to Today and Revision. Abneesh handles storage and API requests. Shreyash handles login, deployment and the final visual design.

**First pull request:** Write the planner input and output types, the Wednesday test at the end of this file, and a minimal implementation that distributes equal-duration tasks. Run it locally with fixtures, without a database or AI key.

## MVP

### Phase 1 — Define the planning model

- [ ] Define the planner types in `packages/contracts/planner.ts`. Include remaining effort, difficulty, priority, prerequisite IDs, optional deadlines, recurring targets and completed units.
- [ ] Export a deterministic `buildPlan(input)` from `packages/planner`. Pass the current date in explicitly. Keep database calls and network requests outside the package.
- [ ] Give Abneesh sample inputs and outputs for a feasible goal, two competing goals and an impossible deadline. Give Shreyash a sample ten-day activity history.
- [ ] Implement a shared study-date helper. Test 03:59 and 04:00 in the user's time zone with a 4 AM cutoff.

### Phase 2 — Generate the schedule

- [ ] Convert available time into daily budgets. Honour leave, date overrides and weekends. Deduct revision and apply a configurable buffer once. Start at 10% for new work and show when the buffer is used.
- [ ] Split work into sessions, respect prerequisites and flag tasks that cannot fit or be split. Reject dependency cycles with a useful reason.
- [ ] Allocate across goals by deadline pressure and priority. Give repeated skips and blockers weight when choosing the first task. Use stable tie-breaking and return a short explanation.
- [ ] Derive weekly targets from daily allocations. Test that two goals cannot use the same minutes and weekly totals equal their daily sums.
- [ ] Return a forecast per goal with the expected finish, days ahead or behind, risk status and missing minutes. Report insufficient availability when there is no predictable finish.

### Phase 3 — Build Today and basic revision

- [ ] Build `/today` with the first task, reason, time budget, remaining queue, progress, forecast and ten-day activity strip. Show tomorrow’s proposed first task at day end.
- [ ] Connect start, done, partial, stuck, skip, move and swap to Abneesh’s task-event API. Add a simple focus timer. Preserve unfinished effort and show a smaller retry step for blocked work.
- [ ] Build `/revision` with a question, reveal button and Got it / Partially / Missed it actions. Start with user-entered questions or completed material.
- [ ] Reserve review time in the same budget. Return missed items sooner than successful ones. Give Abneesh a function to calculate the next review date from the previous result.

### Phase 4 — Replan and recover

- [ ] Recompute from remaining work after progress, missed days, changed hours or leave. Keep completed work and valid manual choices. Spread carryover across available dates.
- [ ] Estimate future duration from comparable completed sessions. Fall back to the user's estimate when evidence is sparse.
- [ ] Show before-and-after forecasts and feasible options to add time, reduce scope or extend the deadline. Send the selected option to Abneesh for confirmation and saving.
- [ ] Run the shared MVP test in unit tests and against the preview. Add cases for partial work, a late-night completion, zero availability and a repeated recalculation.

**MVP sign-off:** A student can start a recommended task, record a partial result, miss a day and see an accurate recovery plan after refreshing.

## After the MVP

### Phase 5 — Personalised revision

- [ ] Add standing practice requests by topic, difficulty, source, frequency and count. Sample only eligible completed material and handle an empty pool.
- [ ] Test 1, 3, 7, 14 and 30-day review gaps. Adapt them to recall results. Add a mistake notebook with retry cards.
- [ ] Calculate topic accuracy with attempt counts and an insufficient-data state. Share the calculation with Shreyash for Insights.

### Phase 6 — Performance metrics

- [ ] Export forecast changes, topic mastery, skipped-task counts and planned-versus-actual effort calculations. Verify the results against a seven-day fixture with Abneesh and Shreyash.

### Phase 7 — Imported practice

- [ ] Let users select imported sheets and filter completed problems for revision. Verify that an imported solve replaces the pending task without awarding duplicate progress.

### Phase 8 — Plan previews

- [ ] Reuse the planner to simulate conversational changes without saving. Return changed tasks, time costs and affected deadlines. Test cancelling a preview.
- [ ] Hand Shreyash representative Today and Revision states for final design. Retest task actions and recall after restyling.

## How the three parts fit together

| Owner | Owns | First handoff |
| --- | --- | --- |
| Shourya | Scheduling, forecasts, revision logic, Today and Revision pages | Typed planner interface and sample output |
| Abneesh | Database, product API, goals, availability, AI, coding imports | Sample user data and API examples |
| Shreyash | Project setup, auth, deployments, shared UI, Insights, mobile and final design | Runnable workspace, test login and preview |

Use the same phase numbers as the product README. **Ship the MVP after Phase 4**, including basic revision. Phases 5–8 expand it. Shreyash does the full visual redesign last. Until then, use a single column, labelled inputs, plain cards, buttons and lists. Each page owner wires up their own actions and loading, empty and error states.

### Working agreement

- Suggested workspace layout — `apps/web` (Next.js), `apps/api` (NestJS), `packages/planner` (plain TypeScript) and `packages/contracts` (shared types). Shreyash creates the workspace. Abneesh owns Prisma migrations and API types, Shourya owns planner types, and Shreyash owns session types.
- Shreyash verifies the session. Abneesh loads that user's data, calls Shourya’s `buildPlan(input)`, and saves the result. Pages read the saved plan through the API. Use fixtures until each dependency is ready.
- Planner input includes the local study date, time zone, day cutoff, available minutes by date, goals, tasks, progress and due reviews. Output includes dated task allocations, the recommended first task and reason, goal forecasts, shortfalls and recovery options. Use stable IDs and integer minutes.
- Use one branch per feature. Include a test or reproducible demo in each pull request. Review changes to shared types with the teammate who consumes them. Tick a box once the change is merged and verified.

### Shared MVP acceptance test

Use a goal of 20 problems by Friday, eight finished by Tuesday and two more finished Wednesday. Each takes 10 minutes. Use **net minutes available for these problems** after other commitments.

1. With 50 minutes each on Thursday and Friday, expect five problems per day.
2. With 40 minutes each, expect a 20-minute shortfall and a suggested fix. Keep the original deadline until the user confirms a change.
3. Mark Thursday off. It must stay empty. Refresh twice and verify the ten completed problems remain counted exactly once.
