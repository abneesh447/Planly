# Planly web · Phase 4

Use Node 22.18+ or Node 24+ and npm. Run from apps/web.

```powershell
npm ci
npm run dev
```

Open /today or /revision on the localhost URL printed by Next. The default is a local demo. It uses the browser's time zone, a 4 AM cutoff and a sample goal. The focus timer survives a reload in the same tab. The demo stores daily snapshots and review cards in browser storage. Reload after the cutoff to carry remaining minutes into the next study day. The most recent snapshot is reused, including existing Phase 3 progress.

## Review the flow

1. Start Two Sum II, pause and refresh. Resume and record 10 minutes using Partial. The session should have 15 minutes left.
2. Choose Stuck to see a tracing exercise, then Done. The goal should show 7 of 10. Try Swap, Move and Skip to clear today's queue.
3. Open Revision. Reveal an answer and rate it. Missed returns in one day, Partially in two, Got it in four initially, then double up to 30. Review time is counted once in Today.

## Phase 4 recovery

- Under Schedule, change a date's minutes or preview a day off. Compare the two forecasts and either cancel or confirm. The demo projects up to 14 days beyond the deadline or current day, whichever is later. Future dates use the standard budget unless overridden. Today's review time is reserved.
- To try recovery with a fresh demo, set today's availability to 10 minutes and the next three dates to 20 minutes each. Confirm each change. Check the proposed time increase, deadline extension or smaller scope. Deferred work stays listed separately.
- Manual moves are prioritised. The recovery function handles independent, pre-expanded sessions as whole blocks. It preserves completed and partial effort and balances displaced sessions against remaining space. It does not guarantee optimal packing.
- Log actual time with Done to supply optional observations. Estimates use the last nine comparable results once at least three are available, bounded between half and twice the original estimate. Group defaults to the goal when no comparison group is supplied.

## Backend handoff

The proposed payloads below use the route names in Abneesh.md. They have been exercised against a local HTTP test double. Confirm the payloads and authentication with the backend before enabling live mode.

Set NEXT_PUBLIC_PLANLY_API_BASE in .env.local to the trusted API root (for example /api behind a same-origin proxy) before starting dev or building. Requests include session cookies. An API failure shows an error and does not fall back to demo data.

| Request | Body | Response |
| --- | --- | --- |
| GET /plan/today | — | TodayData with day and reviewed minutes |
| POST /tasks/:id/events | eventId, studyDate and Action fields | Updated TodayData |
| GET /reviews/due | — | ReviewData with date and cards |
| POST /reviews/:id/attempts | eventId, studyDate and rating | Updated Card with due date and interval |
| POST /plan/preview | studyDate and change | Before and after plans, recovery options and opaque token |
| POST /plan/confirm | eventId and token | Updated TodayData with recovery options |

See [recovery types](lib/recovery.ts). The server should bind a preview token to the signed-in user and plan version, reject stale confirmations and return fresh options on each plan update.

See [API adapter](lib/api.ts), [day and session types](lib/model.ts), [actions](lib/actions.ts), and [cards](lib/cards.ts). The server should enforce ownership, reject stale actions and deduplicate event IDs. The task endpoint uses the session ID from the day response. The shared [nextReview helper](../../packages/planner/src/revision.ts) takes a local study date, rating and previous interval.

## Verification

Run npm test, npm run typecheck and npm run build. To run npm run smoke, start a demo build in a second terminal with npm run start -- -p 3113. The smoke script uses a fresh headless Chrome context at 390 and 1280 pixels. Override CHROME_PATH or PLANLY_URL as needed.

Run `node tests/recovery-smoke.mjs` against the same demo preview to verify carryover, the cutoff, leave, cancellation, refresh and all three recovery choices.
