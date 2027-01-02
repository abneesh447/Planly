import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function seed() {
  if (process.env.NODE_ENV !== "development") throw new Error("Development database only");
  await db.$transaction(async tx => {
    for (const id of ["demo-a", "demo-b"]) {
      await tx.user.upsert({ where: { id }, create: { id }, update: {} });
    }
    const key = { ownerId: "demo-a", id: "sample-arrays" };
    await tx.goal.upsert({
      where: { ownerId_id: key },
      create: {
        ...key, title: "Practise array problems", kind: "quantity", priority: "high",
        units: 20, unit: "problems", minutesPerUnit: 10,
      },
      update: {},
    });
  });
  console.log("Two development accounts ready. Sample goal belongs to demo-a.");
}

seed().finally(() => db.$disconnect());
