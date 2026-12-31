# Planly · Abneesh’s task list

**Your responsibility is getting reliable data into and out of the planner.** Own the database, product API, Goals and availability screens, AI requests and coding integrations. Shourya supplies scheduling logic. Shreyash supplies the authenticated user and hosting environments.

**First pull request:** Create the first Prisma migration, seed two test users and a sample goal, and share a working goal request and response. Use a local fixture for the planner until Shourya’s package is ready.

## MVP

### Phase 1 — Store goals and availability

- [ ] Agree on the verified user ID with Shreyash. Set up PostgreSQL and Prisma in `apps/api`. Own migration order, seed data and local database instructions.
- [ ] Model users, preferences, goals, milestones, tasks, dependencies, availability rules, leave, plan versions, allocations, progress events, review cards and attempts. Link records to their owner.
- [ ] Define API types in `packages/contracts/api.ts`. Share example requests, responses and validation errors with both teammates.
- [ ] Implement create, read, update and archive for goals. Support quantity, time, topic, recurring and project goals. Validate dates, priorities, units and durations.
- [ ] Build `/goals` and the availability editor embedded in Shreyash’s Profile page. Support daily defaults, weekdays, weekends, individual dates, time zone, day cutoff and leave.
- [ ] Test with two accounts. A user must never read or change another user's goals, plans, history or linked profiles.

### Phase 2 — Turn a goal into a saved plan

- [ ] Build manual entry first. Add a server-side AI request that converts one sentence into an editable draft with milestones, tasks, estimates and dependencies. Validate the result and ask for missing essentials.
- [ ] Keep manual setup working when AI is unavailable. Save the draft only after confirmation. Cover invalid AI output with a test.
- [ ] Load the planner input for the signed-in user. Resolve date overrides and leave into raw available minutes. Shourya’s package deducts the buffer and reviews.
- [ ] Call `buildPlan(input)` and save allocations and forecasts together. Return the plan version. Prevent stale responses from overwriting a newer plan.
- [ ] Add goal detail, weekly target and calendar views. Give Shourya a working Today response.

### Phase 3 — Record actions and revision

- [ ] Implement the agreed API surface below. Record focus start/end, completed units, remaining effort, blockers, moves and swaps. Use unique event IDs so retries never award progress twice.
- [ ] Store revision prompts, answers, outcomes and next review dates using Shourya’s review function. Return ten days of activity for Today.
- [ ] Save events and updated progress consistently. Test a double-click, partial completion followed by a retry, and a page refresh.

| Suggested endpoint | Purpose |
| --- | --- |
| `POST /goals/preview` | Parse a sentence without saving |
| `GET /goals`, `POST /goals`, `PATCH /goals/:id` | List, create, edit or archive goals |
| `GET /availability`, `PUT /availability` | Read or replace availability and leave |
| `GET /plan/today`, `GET /plan/week` | Read the current schedule and forecasts |
| `POST /tasks/:id/events` | Record task actions and return the updated plan |
| `GET /reviews/due`, `POST /reviews/:id/attempts` | Load practice and save recall results |
| `POST /plan/preview`, `POST /plan/confirm` | Compare and then apply an approved change |

### Phase 4 — Keep the plan current

- [ ] Recalculate after progress, leave or availability changes and on the first visit after a missed study day. Use Shourya’s date helper. Repeated reads must preserve the same plan.
- [ ] Pass duration history to the planner. Return schedule changes and risks to Today. Require confirmation for changes to scope, deadline or time budget.
- [ ] Reject an outdated preview if new work was completed after it was generated. Ask the client to refresh the comparison.
- [ ] Run the shared MVP scenario at the API level. Give Shreyash a repeatable seed command for the preview environment.

**MVP sign-off:** A goal survives sign-out and sign-in, activity is counted once, and the stored plan agrees with the forecast shown on Today.

## After the MVP

### Phase 5 — Revision storage

- [ ] Add practice rules, difficulty and source filters, mistake notes and retry links. Expose eligible completed problems and review history to Shourya.

### Phase 6 — Reporting

- [ ] Provide a weekly summary endpoint for Shreyash with planned and actual time, completions, carryover, study dates and topic attempts. Reconcile it against raw events and Shourya’s calculations.

### Phase 7 — Coding integrations

- [ ] Start with CSV and custom sheet import. Add column validation, duplicate detection, a preview and row-level error messages.
- [ ] Check supported access for LeetCode, Codeforces, CodeChef and GitHub separately. Document available fields and limitations. Ship one reliable integration before expanding.
- [ ] Build account linking and disconnect controls inside Profile. Keep provider credentials server-side. Match verified solves to stable problem IDs, deduplicate repeated syncs and retain manual completion.
- [ ] Pass available ratings, counts and activity to Insights. Test provider downtime, revoked access and reconnects.

### Phase 8 — Conversational edits

- [ ] Translate requests into validated change proposals. Call Shourya’s preview logic and show differences on Goals. Reuse confirmation and cancellation.
- [ ] Support Shreyash’s offline queue with event IDs and version checks. Retest the Goals and availability forms after final styling.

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
