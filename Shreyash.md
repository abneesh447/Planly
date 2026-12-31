# Planly · Shreyash’s task list

**You own authentication, deployment and the final design pass.** Set up the project so the team can work in parallel. You also own the app shell, Profile, Insights, end-to-end testing and mobile delivery. Leave visual polish until the features are complete.

**First pull request:** Create the workspace, add install and run instructions, and render five plain routes with a test fixture. Give Abneesh and Shourya a working starting point before spending time on styling.

## MVP

### Phase 1 — Get everyone running

- [ ] Scaffold the workspace described below. Add TypeScript, a shared lockfile, environment examples without secrets, and scripts for development, build, lint, type checks and tests.
- [ ] Add navigation for Today, Goals, Revision, Insights and Profile. Provide plain inputs, buttons, cards, lists and accessible feedback states. Leave page behaviour to the assigned owners.
- [ ] Choose one authentication provider with email and Google sign-in. Implement sign-in, callback, sign-out, session renewal and appropriate email verification or recovery.
- [ ] Define the verified identity in `packages/contracts/session.ts`. Provide the API guard and current-user helper to Abneesh. Reject expired sessions and ignore user IDs supplied as proof of identity by the browser.
- [ ] Build `/profile` with account details, theme preference and sign-out. Reserve places for Abneesh’s availability and linked-account controls.
- [ ] Give teammates local test-account instructions. Keep any fixture-only sign-in outside deployed builds. Verify protected routes redirect signed-out users.

### Phase 2 — Preview deployment and team workflow

- [ ] Configure continuous integration for pull requests. Run lint, type checks, tests and production builds, including Shourya’s planner tests.
- [ ] Set up separate preview and production environments for web, API and database. Configure environment variables, allowed origins, auth redirects and a health endpoint. Keep secrets out of client bundles and logs.
- [ ] Run migrations supplied by Abneesh against the preview database. Seed test data only in non-production environments. Document deployment order and how to roll back.
- [ ] Give both teammates the preview URL. Verify a fresh browser can sign in, save a goal and reload it. Keep a simple release log.

### Phase 3 — Integrate the daily flow

- [ ] Connect Profile to Abneesh’s availability editor. Check that a time change is reflected in Shourya’s Today page.
- [ ] Add end-to-end tests for sign-in, manual goal setup, Today, a partial task, a revision answer and sign-out. Include a second account to check isolation.
- [ ] Verify mobile navigation, keyboard focus, readable errors and usable controls. Keep the current layout simple.

### Phase 4 — Release the MVP

- [ ] Run the shared scenario below in the preview. Test expired sessions, browser refresh, a failed save and two quick clicks on Done.
- [ ] Verify manual planning still works with AI unavailable. Check that account switching cannot expose the previous user’s cached plan.
- [ ] Set up error monitoring, database backups and a tested restore procedure. Document environment names, migration steps, health checks and rollback.
- [ ] Deploy the tested release after team sign-off. Smoke-test login, goal creation, task completion, replanning and sign-out. Record the release version and known issues.

**MVP sign-off:** Each teammate can start from a clean checkout. A new user can complete the shared test on a deployed build using a phone or desktop.

## After the MVP

### Phase 5 — Revision integration

- [ ] Test the reveal-and-rate flow, repeated practice, mistake notebook and empty states. Verify that missed cards return sooner using Shourya’s sample data.

### Phase 6 — Insights and weekly review

- [ ] Build `/insights` using Abneesh’s summary endpoint and Shourya’s metrics. Show study time, pace, completion, skipped work, estimate accuracy and topic performance with attempt counts.
- [ ] Add the activity heatmap, current and best streaks on Profile, and a weekly report covering carryover and the next targets. Check the 4 AM boundary.
- [ ] Verify totals against the team’s seven-day fixture. Provide a readable list or table for every chart.

### Phase 7 — Connected accounts

- [ ] Integrate Abneesh’s account controls into Profile. Show available ratings, problem counts, activity, last sync and failures in Insights. Handle unsupported fields without displaying false zeroes.
- [ ] Configure supported provider callbacks in preview and production. Test disconnect and reconnect without duplicate history.

### Phase 8 — Mobile delivery and final design

- [ ] Make the web app installable. Add offline task access with per-account storage, retryable events and conflict handling. Clear private cached data on logout.
- [ ] Add opt-in reminders for risks and revision. Evaluate a native app or widget after measuring demand.
- [ ] Test conversational change previews, confirmation and cancellation with both teammates.

### Last task — Final visual design across all pages

- [ ] Collect working screens and sample states from both teammates. Cover new accounts, busy days, missed deadlines, empty revision queues and disconnected profiles.
- [ ] Set typography, spacing, colours, light and dark themes, and shared component styles. Apply them consistently to authentication, Today, Goals, Revision, Insights and Profile.
- [ ] Make the recommended first task and deadline status easy to scan. Keep advanced controls one level deeper. Use text alongside colour for warnings.
- [ ] Check small phones, tablets and desktop widths, keyboard navigation, contrast and zoom. Run the full end-to-end suite again and compare key flows with the pre-design build.
- [ ] Publish the final build after the team verifies functionality. Record the deployed version and update the project setup and feature documentation.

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
