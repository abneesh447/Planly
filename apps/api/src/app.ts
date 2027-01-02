import "reflect-metadata";
import {
  Body, Controller, Get, Header, Injectable, Module, NotFoundException,
  OnModuleDestroy, Param, Patch, Post, Put,
} from "@nestjs/common";
import { PrismaClient, type Goal } from "@prisma/client";
import type { Availability, SavedGoal } from "../../../packages/contracts/api";
import { Owner } from "./identity";
import { availabilitySchema, goalSchema, patchSchema, validate } from "./validation";

@Injectable()
export class Database extends PrismaClient implements OnModuleDestroy {
  async onModuleDestroy() { await this.$disconnect(); }
}

const dateOnly = (date: Date) => date.toISOString().slice(0, 10);

function present({ ownerId, createdAt, updatedAt, deadline, ...goal }: Goal): SavedGoal {
  return { ...goal, deadline: deadline ? dateOnly(deadline) : null };
}

@Controller("goals")
export class Goals {
  constructor(private db: Database) {}

  @Get()
  @Header("Cache-Control", "private, no-store")
  async list(@Owner() ownerId: string): Promise<SavedGoal[]> {
    const goals = await this.db.goal.findMany({
      where: { ownerId }, orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
    return goals.map(present);
  }

  @Get(":id")
  @Header("Cache-Control", "private, no-store")
  async get(@Owner() ownerId: string, @Param("id") id: string) {
    const goal = await this.db.goal.findUnique({ where: { ownerId_id: { ownerId, id } } });
    if (!goal) throw new NotFoundException("Goal not found");
    return present(goal);
  }

  @Post()
  async create(@Owner() ownerId: string, @Body() body: unknown) {
    const data = validate(goalSchema, body);
    return present(await this.db.goal.create({
      data: { ownerId, ...data, deadline: data.deadline ? new Date(data.deadline) : null },
    }));
  }

  @Patch(":id")
  async update(@Owner() ownerId: string, @Param("id") id: string, @Body() body: unknown) {
    const patch = validate(patchSchema, body);
    return this.db.$transaction(async tx => {
      const where = { ownerId_id: { ownerId, id } };
      const existing = await tx.goal.findUnique({ where });
      if (!existing) throw new NotFoundException("Goal not found");
      const { id: _, archived, ...draft } = present(existing);
      const { archived: nextArchived, ...fields } = patch;
      const data = validate(goalSchema, { ...draft, ...fields });
      return present(await tx.goal.update({
        where, data: { ...data, deadline: data.deadline ? new Date(data.deadline) : null,
          archived: nextArchived ?? archived },
      }));
    });
  }
}

@Controller("availability")
export class Schedule {
  constructor(private db: Database) {}

  @Get()
  @Header("Cache-Control", "private, no-store")
  async read(@Owner() ownerId: string): Promise<Availability> {
    const user = await this.db.user.findUnique({
      where: { id: ownerId },
      include: {
        rules: true, preferences: true,
        exceptions: { orderBy: { date: "asc" } }, leave: { orderBy: { date: "asc" } },
      },
    });
    if (!user) throw new NotFoundException("Account not seeded");
    return {
      timeZone: user.preferences?.timeZone ?? "UTC",
      cutoffHour: user.preferences?.cutoffHour ?? 4,
      dailyMinutes: user.rules?.dailyMinutes ?? 60,
      weekdayMinutes: user.rules?.weekdayMinutes ?? null,
      weekendMinutes: user.rules?.weekendMinutes ?? null,
      overrides: user.exceptions.map(e => ({ date: dateOnly(e.date), minutes: e.minutes })),
      leave: user.leave.map(e => dateOnly(e.date)),
    };
  }

  @Put()
  async replace(@Owner() ownerId: string, @Body() body: unknown): Promise<Availability> {
    const input = validate(availabilitySchema, body);
    const { timeZone, cutoffHour, overrides, leave, ...rules } = input;
    const prefs = { timeZone, cutoffHour };
    await this.db.$transaction(async tx => {
      await tx.preferences.upsert({ where: { ownerId }, create: { ownerId, ...prefs }, update: prefs });
      await tx.availability.upsert({ where: { ownerId }, create: { ownerId, ...rules }, update: rules });
      await tx.dateOverride.deleteMany({ where: { ownerId } });
      await tx.leave.deleteMany({ where: { ownerId } });
      if (overrides.length) await tx.dateOverride.createMany({
        data: overrides.map(({ date, minutes }) => ({ ownerId, date: new Date(date), minutes })),
      });
      if (leave.length) await tx.leave.createMany({
        data: leave.map(date => ({ ownerId, date: new Date(date) })),
      });
    });
    return input;
  }
}

@Module({ controllers: [Goals, Schedule], providers: [Database] })
export class AppModule {}
