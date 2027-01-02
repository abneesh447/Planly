# Planly API · Goals and availability

Phase 1 stores goals and study hours in PostgreSQL. Today, Sheets and Revision still run their own demo. Connecting the saved data to the planner is Phase 2.

## Local setup

Use Node 24, npm and a local PostgreSQL database. Create an empty database owned by a development role, e.g. `createdb -U planly planly_dev`. Run the following from `apps/api` in PowerShell.

```powershell
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set DATABASE_URL in .env to the connection string for your local database. Generate two different random keys by running the Node command twice. Put the first in PLANLY_DEMO_KEY and the second in PLANLY_SECOND_KEY. Keep .env private. The API binds to 127.0.0.1 on port 4100 by default.

```powershell
npm ci
npm run generate
npm run migrate
npm run seed
npm test
npm start
```

Migrate applies committed migrations in timestamp order. For a schema change, use `npx prisma migrate dev --name describe_change` on a development database with shadow database privileges. Commit the new migration. Seed builds TypeScript and upserts two fixture accounts and one sample goal without resetting edits. Rebuild with `npm run build` after editing API code. Tests apply migrations in a separate randomly named schema on the local database and drop that schema afterward.

In another terminal, run `npm ci` and `npm run dev` from `apps/web`. Open http://127.0.0.1:3000/goals using the same origin as WEB_ORIGIN. Paste a key into the development form. The first account starts with an array practice goal. The second starts empty. Profile edits availability. Disconnect clears the tab's development key. No real sign-in or cross-device session exists yet.

## Identity handoff

The temporary development adapter accepts two opaque bearer keys only when NODE_ENV is development. It resolves them on the server to demo-a and demo-b. A user ID from a request body, query or header is never proof of identity. All calls reject unrecognised credentials. Keep this fixture on loopback.

Shreyash and Abneesh still need to agree on the verified session subject. Replace the adapter in src/identity.ts with Shreyash's verified session, map the subject to a stable User.id and provision that user before calling these routes. Then set NEXT_PUBLIC_STUDY_API in the web app to the session-backed API root. This switches Goals and Profile to cookie-based requests. Leave NEXT_PUBLIC_PLANLY_API_BASE unset until the Today and Revision routes exist.

## HTTP examples

See [shared types](../../packages/contracts/api.ts) for JSON shapes. Dates use YYYY-MM-DD in the student's calendar. Targets and durations are integers. Goals may have no deadline. Only recurring goals use a period of day or week.

From apps/api, run this example in another PowerShell terminal with the development server running.

```powershell
$key = (Get-Content .env | Where-Object { $_ -like 'PLANLY_DEMO_KEY=*' }).Split('=',2)[1]
$headers = @{ Authorization = "Bearer $key" }
$url = "http://127.0.0.1:4100"
$goal = @{
  title = "Learn SQL"; kind = "topic"; priority = "medium"; deadline = $null
  units = 6; unit = "topics"; minutesPerUnit = 45; period = $null
}
Invoke-RestMethod -Method Post -Uri "$url/goals" -Headers $headers -ContentType "application/json" -Body ($goal | ConvertTo-Json)
Invoke-RestMethod -Uri "$url/goals" -Headers $headers
```

POST /goals returns 201 and the saved record. Example response

```json
{
  "id": "a7e2bb97-55e2-4de7-a7f9-209b40f46f88",
  "title": "Learn SQL", "kind": "topic", "priority": "medium", "deadline": null,
  "units": 6, "unit": "topics", "minutesPerUnit": 45, "period": null, "archived": false
}
```

GET /goals includes archived goals. GET /goals/:id reads one goal. PATCH /goals/:id accepts changed fields including `{"archived":true}` or `{"archived":false}`. An unknown goal or another user's goal returns 404.

GET /availability reads the saved rules. PUT /availability replaces all rules and exceptions together. Null inherits the daily default, zero means no availability. Each date can appear only once across leave and overrides. A sample PUT body and response

```json
{
  "dailyMinutes": 60, "weekdayMinutes": null, "weekendMinutes": 120,
  "cutoffHour": 4, "timeZone": "Asia/Kolkata",
  "overrides": [{"date":"2028-02-05","minutes":30}],
  "leave": ["2028-02-06"]
}
```

Invalid data returns 400. For example, patching a quantity goal with a period returns

```json
{
  "message": "Check the submitted fields",
  "issues": [{"field":"period","message":"Only recurring goals require a daily or weekly period"}]
}
```

## Browser tests

Use a **separate** development database or schema with fresh seed data. The browser test creates goals and replaces the first fixture's availability. For example, append `?schema=browser_phase1` to the local development database URL before migrating and seeding. Run the API with WEB_ORIGIN=http://127.0.0.1:3113. From apps/web run `npm run build` then `npm run start -- -p 3113`. In a separate terminal from apps/web, run

```powershell
node --env-file=../api/.env tests/goals-smoke.mjs
npm run smoke:all
```

The tests use Chrome at 390 and 1280 pixels. Set CHROME_PATH for a non-default installation.
