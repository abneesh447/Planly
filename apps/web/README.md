# Planly web · Phase 8

Use Node 22.18+ or Node 24+ and npm. Run from apps/web.

```powershell
npm ci
npm run dev
```

Open /today or /revision on the localhost URL printed by Next. The default is a local demo. It uses the browser's time zone, a 4 AM cutoff and a sample goal. The focus timer survives a reload in the same tab. The demo stores daily snapshots and review cards in browser storage. Reload after the cutoff to carry remaining minutes into the next study day. The most recent snapshot is reused, including existing Phase 3 progress.

## Goals and Profile · Phase 1

Use the [local API setup](../api/README.md) for /goals and /profile. Both routes save to PostgreSQL and use separate development credentials. Open http://127.0.0.1:3000/goals with the API running, then connect with either fixture key. The Profile route currently hosts the availability editor. Today, Revision and Sheets keep using the demo described below until their API endpoints are ready.

## Review the flow

1. Start Two Sum II, pause and refresh. Resume and record 10 minutes using Partial. The session should have 15 minutes left.
2. Choose Stuck to see a tracing exercise, then Done. The goal should show 7 of 10. Try Swap, Move and Skip to clear today's queue.
3. Open Revision. Reveal an answer and rate it. Review time is counted once in Today.

## Phase 4 recovery

- Under Schedule, change a date's minutes or preview a day off. Compare the two forecasts and either cancel or confirm. The demo projects up to 14 days beyond the deadline or current day, whichever is later. Future dates use the standard budget unless overridden. Today's review time is reserved.
- To try recovery with a fresh demo, set today's availability to 10 minutes and the next three dates to 20 minutes each. Confirm each change. Check the proposed time increase, deadline extension or smaller scope. Deferred work stays listed separately.
- Manual moves are prioritised. The recovery function handles independent, pre-expanded sessions as whole blocks. It preserves completed and partial effort and balances displaced sessions against remaining space. It does not guarantee optimal packing.
- Log actual time with Done to supply optional observations. Estimates use the last nine comparable results once at least three are available, bounded between half and twice the original estimate. Group defaults to the goal when no comparison group is supplied.

## Phase 5 revision

- Add a card for any subject. Leave the studied box unchecked to keep new material out of practice. Open Card library to pause or mark a card studied.
- Save one practice schedule. Filter by topic, worksheet or source, and difficulty. Choose daily, alternate days or weekly, starting on the save date. The count is a cap. Due cards appear oldest first, with equal dates shuffled consistently for each study day. Clear the schedule to see all eligible cards.
- A miss resets the interval to 1 day. Full recall starts at 3 days and progresses to 7, 14 and 30. Partial recall steps down one interval, with a minimum of 1 day. The next eligible date respects the practice schedule.
- Missed and partial answers appear in the notebook. Notes and retry results persist in the same browser. Quick retries do not change the scheduled review or accuracy.
- Insights can import [topicMastery](../../packages/planner/src/mastery.ts) from the planner entry point. Pass topic names and dated ratings. Full recall divided by all scheduled attempts gives accuracy. Below five attempts there is no rating. Starting at five, 80% or higher is strong, 50% to below 80% is improving and lower scores are shaky. Older cards contribute only their last known rating.

## Phase 7 · Personal worksheets

Open /sheets and choose **Add sheet**. Write rows, upload UTF-8 CSV/TSV, or paste spreadsheet cells with a header row. Excel and Google Sheets users can copy a range directly or export CSV. There is no direct workbook or cloud sync. A sample CSV is available in the editor.

| Column | Behaviour |
| --- | --- |
| Question or Task | Required. Any subject or activity, up to 1,500 characters. |
| Answer or Notes | Optional, up to 4,000 characters. Without an answer, check against the original material. |
| Topic | Defaults to General. |
| Difficulty | Easy, Medium (default) or Hard. |
| Minutes | 1–120, defaults to 5. |
| Completed | Yes or No, defaults to No. |
| ID | Optional stable ID per sheet. Otherwise the normalised question identifies the row. |

Review errors before saving. A batch accepts up to 1,000 items and files up to 1 MB. Use distinct IDs for repeated prompts. Reimporting a sheet with the same name merges matching rows and keeps previous attempts, pauses and completion. Missing rows are kept. Use the same ID for a renamed prompt.

Only explicitly planned pending items become study sessions. The planner chooses a date that fits. Completing a linked item in Today updates its worksheet. Marking it completed on the sheet or importing an updated status retires the linked session once, without assuming extra study minutes. Existing unlinked completed rows are revision material only. Filter by sheet, topic and difficulty to revise completed items. The saved practice schedule and due dates still apply.

Run `node tests/sheets-smoke.mjs` against the demo preview for manual entry, CSV upload, TSV updates, filtered revision, repeated completion and two-way progress.

## Backend handoff

The proposed payloads below use the route names in Abneesh.md. They have been exercised against a local HTTP test double. Confirm the payloads and authentication with the backend before enabling live mode.

Set NEXT_PUBLIC_PLANLY_API_BASE in .env.local to the trusted API root (for example /api behind a same-origin proxy) before starting dev or building. Requests include session cookies. An API failure shows an error and does not fall back to demo data.

| Request | Body | Response |
| --- | --- | --- |
| GET /plan/today | — | TodayData with day and reviewed minutes |
| POST /tasks/:id/events | eventId, studyDate and Action fields | Updated TodayData |
| GET /reviews/due | — | ReviewData with study date, complete card library including attempts and mistakes, and optional rule |
| POST /reviews/cards | card for creation or update | Updated ReviewData |
| POST /sheets/import | sheet with name and validated rows | Updated ReviewData |
| POST /sheets/plan | id of the pending card | Updated ReviewData |
| POST /sheets/complete | id of the completed card | Updated ReviewData |
| POST /reviews/rule | rule or null to clear | Updated ReviewData |
| POST /reviews/:id/attempts | eventId, studyDate and rating | Updated Card with due date and interval |
| POST /plan/preview | studyDate and change | Before and after plans, recovery options and opaque token |
| POST /plan/confirm | eventId and token | Updated TodayData with recovery options |

See [recovery types](lib/recovery.ts). The server should bind a preview token to the signed-in user and plan version, reject stale confirmations and return fresh options on each plan update.

See [API adapter](lib/api.ts), [day and session types](lib/model.ts), [actions](lib/actions.ts), and [cards](lib/cards.ts). The server should enforce ownership, reject stale actions and deduplicate event IDs. The task endpoint uses the session ID from the day response. The shared [nextReview helper](../../packages/planner/src/revision.ts) takes a local study date, rating and previous interval.

## Verification

Run npm test, npm run typecheck and npm run build. To run npm run smoke, start a demo build in a second terminal with npm run start -- -p 3113. The smoke script uses a fresh headless Chrome context at 390 and 1280 pixels. Override CHROME_PATH or PLANLY_URL as needed.

Run `node tests/recovery-smoke.mjs` against the same demo preview to verify carryover, the cutoff, leave, cancellation, refresh and all three recovery choices.

Run `node tests/revision-smoke.mjs` for the French workbook, weekly scheduling, notebook and mastery checks. All browser checks require the demo preview.

## Phase 6 · Today summary

Open Today → Last 7 study days → Review the week. Demo snapshots include a per-day event list. The rolling window covers today and the previous six study dates. Older snapshots without events do not contribute invented task times or skips. Existing scheduled card ratings are included. In live mode the summary renders when the Today response includes the optional `weekly` property. See [the planner handoff](../../packages/planner/README.md#phase-6--weekly-metrics) for the shared calculation and fixture.

For live sheet endpoints, validate inputs on the server, enforce account ownership, and atomically deduplicate by user, worksheet and row key. Reconcile linked sessions by exact ID. See [sheet operations](lib/sheets.ts) and [parser](lib/worksheet.ts). These routes have only been tested with a local test double.

## Phase 8 · Schedule previews

In Today, open Schedule and use “What if my plans change?”. The local parser accepts one English request at a time. It works without an AI key. Try these examples.

- I only have 30 minutes today
- I have 30 minutes left today
- Add 15 minutes tomorrow
- Take the next three days off
- Pause French for 2 days
- Extend my deadline by 2 days
- Move my deadline to 2027-02-10 (use a future date)

Times set the whole daily budget unless you specify “left today”. A break starts today, preserves logged minutes and leaves unfinished reviews due. A pause applies to the exact title or topic of pending study sessions for 1–14 calendar days. Revision rules are separate. The current demo uses one plan deadline. Unsupported requests show an error without saving.

### Integration for Abneesh

[Request parsing](lib/requests.ts) returns a typed [Change](lib/recovery.ts). A model-backed parser can return the same structured proposal. Validate it on the server against the current user's plan. The new change kinds are break (days), pause (ids and days) and deadline (absolute date). Run preview on a copy and return before, after, options, impact and a version-bound confirmation token. Impact reports changed sessions, moved minutes, available minutes gained or lost, finish shift, missing minutes and both deadlines. Discard a cancelled preview. Reject stale confirmations and apply an accepted change once. The demo uses a local snapshot check.

### Design handoff for Shreyash

Start a demo production build on port 3113 using the verification instructions above. Run `npm run handoff` inside apps/web and open the generated `planly-handoff.html`. The self-contained gallery is ignored by Git and regenerates with synthetic data. It captures eight states at phone and desktop widths.

| Screen | States | Preserve during styling |
| --- | --- | --- |
| Today | Busy day, blocked task | Visible first action, reason, retry and remaining time |
| Schedule | Preview, deadline at risk | Comparable dates, changed tasks, impact, cancellation and clear confirmation |
| Revision | Hidden solution, revealed solution | Answer stays hidden until requested. Each rating is reachable. |
| Notebook | Missed answer, empty revision queue | Retry and notes remain accessible without changing scheduled accuracy. |

Run `npm run smoke:all` after restyling. These checks cover actions, timers, worksheet progress, scheduled recall, recovery, preview cancellation and stale updates. Regenerate the gallery to compare the layouts and check keyboard navigation and zoom before release. This does not verify offline sync or a live API.
