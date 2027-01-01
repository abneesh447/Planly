# Planly web · Phase 3

Use Node 22.18+ or Node 24+ and npm. Run from apps/web.

```powershell
npm ci
npm run dev
```

Open /today or /revision on the localhost URL printed by Next. The default is a local demo. It uses the browser's time zone, a 4 AM cutoff and a sample goal. The focus timer survives a reload in the same tab. Tasks are saved per demo study day and a fresh scenario starts on a new day. Review cards persist locally. Reload after the cutoff. This demo does not implement multi-day recovery.

## Review the flow

1. Start Two Sum II, pause and refresh. Resume and record 10 minutes using Partial. The session should have 15 minutes left.
2. Choose Stuck to see a tracing exercise, then Done. The goal should show 7 of 10. Try Swap, Move and Skip to clear today's queue.
3. Open Revision. Reveal an answer and rate it. Missed returns in one day, Partially in two, Got it in four initially, then double up to 30. Review time is counted once in Today.

## Backend handoff

The proposed payloads below use the route names in Abneesh.md. They have been exercised against a local HTTP test double. Confirm the payloads and authentication with the backend before enabling live mode.

Set NEXT_PUBLIC_PLANLY_API_BASE in .env.local to the trusted API root (for example /api behind a same-origin proxy) before starting dev or building. Requests include session cookies. An API failure shows an error and does not fall back to demo data.

| Request | Body | Response |
| --- | --- | --- |
| GET /plan/today | — | TodayData with day and reviewed minutes |
| POST /tasks/:id/events | eventId, studyDate and Action fields | Updated TodayData |
| GET /reviews/due | — | ReviewData with date and cards |
| POST /reviews/:id/attempts | eventId, studyDate and rating | Updated Card with due date and interval |

See [API adapter](lib/api.ts), [day and session types](lib/model.ts), [actions](lib/actions.ts), and [cards](lib/cards.ts). The server should enforce ownership, reject stale actions and deduplicate event IDs. The task endpoint uses the session ID from the day response. The shared [nextReview helper](../../packages/planner/src/revision.ts) takes a local study date, rating and previous interval.

## Verification

Run npm test, npm run typecheck and npm run build. To run npm run smoke, start a demo build in a second terminal with npm run start -- -p 3113. The smoke script uses a fresh headless Chrome context at 390 and 1280 pixels. Override CHROME_PATH or PLANLY_URL as needed.
