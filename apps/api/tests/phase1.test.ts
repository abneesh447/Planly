import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { NestFactory } from "@nestjs/core";
import type { INestApplication } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { AppModule, Database } from "../src/app";
import { developmentIdentity } from "../src/identity";
import type { Availability, GoalDraft } from "../../../packages/contracts/api";

const schema = "test_" + randomUUID().replaceAll("-", "");
const a = randomUUID(), b = randomUUID();
let app: INestApplication;
let root: string;
let admin: PrismaClient;

before(async () => {
  const url = new URL(process.env.DATABASE_URL!);
  assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname), "Use a local test database");
  admin = new PrismaClient({ datasourceUrl: url.href });
  url.searchParams.set("schema", schema);
  Object.assign(process.env, {
    DATABASE_URL: url.href, NODE_ENV: "development", PLANLY_DEMO_KEY: a, PLANLY_SECOND_KEY: b,
  });
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"]);
  app = await NestFactory.create(AppModule, { logger: false });
  await app.get(Database).user.createMany({ data: [{ id: "demo-a" }, { id: "demo-b" }] });
  await app.listen(0, "127.0.0.1");
  root = await app.getUrl();
});

after(async () => {
  await app?.close();
  if (admin) {
    try {
      // This schema name is generated entirely inside this process.
      await admin.$executeRawUnsafe('DROP SCHEMA IF EXISTS "' + schema + '" CASCADE');
    } finally { await admin.$disconnect(); }
  }
});

async function request(key: string, path: string, method = "GET", body?: unknown,
                       expected = method === "POST" ? 201 : 200) {
  const response = await fetch(root + path, {
    method, headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  assert.equal(response.status, expected, JSON.stringify(data));
  return data;
}

const goal: GoalDraft = {
  title: "Solve arrays", kind: "quantity", priority: "high", deadline: "2028-02-29",
  units: 20, unit: "problems", minutesPerUnit: 10, period: null,
};
const schedule: Availability = {
  dailyMinutes: 45, weekdayMinutes: null, weekendMinutes: 90,
  cutoffHour: 4, timeZone: "Asia/Kolkata", leave: ["2028-02-29"],
  overrides: [{ date: "2028-02-27", minutes: 0 }],
};

test("identity fails closed outside development and ignores supplied owners", async () => {
  assert.equal(developmentIdentity("Bearer " + a, { ...process.env, NODE_ENV: "production" }), null);
  await request("demo-a", "/goals?ownerId=demo-a", "GET", undefined, 401);
  await request("", "/availability", "PUT", schedule, 401);
  await request(a, "/goals", "POST", { ...goal, ownerId: "demo-b" }, 400);
});

test("five goal kinds persist, support changes and can be archived and restored", async () => {
  for (const kind of ["quantity", "time", "topic", "recurring", "project"]) {
    const input = { ...goal, kind, period: kind === "recurring" ? "week" : null };
    const saved = await request(a, "/goals", "POST", input);
    const path = "/goals/" + saved.id;
    assert.deepEqual(await request(a, path), { ...input, id: saved.id, archived: false });
    const updated = await request(a, path, "PATCH", { title: "New title", deadline: null, archived: true });
    assert.deepEqual(updated, { ...saved, title: "New title", deadline: null, archived: true });
    assert.equal((await request(a, path, "PATCH", { archived: false })).archived, false);
  }
});

test("foreign goals cannot be listed, read, changed, archived or attached to tasks", async () => {
  const saved = await request(a, "/goals", "POST", goal);
  const path = "/goals/" + saved.id;
  assert.deepEqual(await request(b, "/goals?ownerId=demo-a"), []);
  await request(b, path, "GET", undefined, 404);
  await request(b, path, "PATCH", { archived: true }, 404);
  await request(b, path, "PATCH", { units: 2 }, 404);
  assert.deepEqual(await request(a, path), saved);
  await assert.rejects(app.get(Database).task.create({ data: {
    ownerId: "demo-b", goalId: saved.id, title: "Foreign", totalUnits: 1, minutesPerUnit: 10,
  } }), { code: "P2003" });
});

test("invalid goals and changes are rejected before writing", async () => {
  for (const invalid of [{ title: " " }, { unit: "" }, { units: 0 }, { priority: "urgent" },
    { deadline: "2027-02-29" }, { minutesPerUnit: -1 }, { units: 1.5 }, { period: "day" }]) {
    const error = await request(a, "/goals", "POST", { ...goal, ...invalid }, 400);
    assert.ok(error.issues.length);
  }
  const saved = await request(a, "/goals", "POST", goal);
  const path = "/goals/" + saved.id;
  await request(a, path, "PATCH", { kind: "recurring" }, 400);
  await request(a, path, "PATCH", { ownerId: "demo-b" }, 400);
  assert.deepEqual(await request(a, path), saved);
});

test("availability is per account, supports replacement, and rejects conflicting dates", async () => {
  const initial = await request(b, "/availability");
  await request(a, "/availability", "PUT", schedule);
  for (const invalid of [{ dailyMinutes: 1441 }, { cutoffHour: 24 }, { timeZone: "Invalid/City" },
    { leave: ["2028-02-27"] }, { leave: ["2027-01-01", "2027-01-01"] }, { ownerId: "demo-b" }]) {
    await request(a, "/availability", "PUT", { ...schedule, ...invalid }, 400);
  }
  assert.deepEqual(await request(a, "/availability"), schedule);
  assert.deepEqual(await request(b, "/availability"), initial);
  await request(a, "/availability", "PUT", initial);
  assert.deepEqual(await request(a, "/availability"), initial);
});
