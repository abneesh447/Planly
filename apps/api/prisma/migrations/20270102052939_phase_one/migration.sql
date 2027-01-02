-- CreateEnum
CREATE TYPE "GoalKind" AS ENUM ('quantity', 'time', 'topic', 'recurring', 'project');

-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('low', 'medium', 'high');

-- CreateEnum
CREATE TYPE "Period" AS ENUM ('day', 'week');

-- CreateEnum
CREATE TYPE "Rating" AS ENUM ('got', 'partial', 'missed');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Preferences" (
    "ownerId" TEXT NOT NULL,
    "timeZone" TEXT NOT NULL DEFAULT 'UTC',
    "cutoffHour" INTEGER NOT NULL DEFAULT 4,

    CONSTRAINT "Preferences_pkey" PRIMARY KEY ("ownerId")
);

-- CreateTable
CREATE TABLE "Availability" (
    "ownerId" TEXT NOT NULL,
    "dailyMinutes" INTEGER NOT NULL DEFAULT 60,
    "weekdayMinutes" INTEGER,
    "weekendMinutes" INTEGER,

    CONSTRAINT "Availability_pkey" PRIMARY KEY ("ownerId")
);

-- CreateTable
CREATE TABLE "DateOverride" (
    "ownerId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "minutes" INTEGER NOT NULL,

    CONSTRAINT "DateOverride_pkey" PRIMARY KEY ("ownerId","date")
);

-- CreateTable
CREATE TABLE "Leave" (
    "ownerId" TEXT NOT NULL,
    "date" DATE NOT NULL,

    CONSTRAINT "Leave_pkey" PRIMARY KEY ("ownerId","date")
);

-- CreateTable
CREATE TABLE "Goal" (
    "ownerId" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" "GoalKind" NOT NULL,
    "priority" "Priority" NOT NULL,
    "deadline" DATE,
    "units" INTEGER NOT NULL,
    "unit" TEXT NOT NULL,
    "minutesPerUnit" INTEGER NOT NULL,
    "period" "Period",
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Goal_pkey" PRIMARY KEY ("ownerId","id")
);

-- CreateTable
CREATE TABLE "Milestone" (
    "ownerId" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "deadline" DATE,

    CONSTRAINT "Milestone_pkey" PRIMARY KEY ("ownerId","goalId","id")
);

-- CreateTable
CREATE TABLE "Task" (
    "ownerId" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "milestoneId" TEXT,
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "totalUnits" INTEGER NOT NULL,
    "minutesPerUnit" INTEGER NOT NULL,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("ownerId","id")
);

-- CreateTable
CREATE TABLE "Dependency" (
    "ownerId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "prerequisiteId" TEXT NOT NULL,

    CONSTRAINT "Dependency_pkey" PRIMARY KEY ("ownerId","taskId","prerequisiteId")
);

-- CreateTable
CREATE TABLE "PlanVersion" (
    "ownerId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "forecasts" JSONB NOT NULL,

    CONSTRAINT "PlanVersion_pkey" PRIMARY KEY ("ownerId","version")
);

-- CreateTable
CREATE TABLE "Allocation" (
    "ownerId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "sessionId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "units" INTEGER NOT NULL,
    "minutes" INTEGER NOT NULL,

    CONSTRAINT "Allocation_pkey" PRIMARY KEY ("ownerId","version","sessionId")
);

-- CreateTable
CREATE TABLE "ProgressEvent" (
    "ownerId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "studyDate" DATE NOT NULL,
    "minutes" INTEGER,
    "units" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ProgressEvent_pkey" PRIMARY KEY ("ownerId","eventId")
);

-- CreateTable
CREATE TABLE "ReviewCard" (
    "ownerId" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "taskId" TEXT,
    "question" TEXT NOT NULL,
    "answer" TEXT,
    "topic" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL,
    "due" DATE NOT NULL,
    "interval" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ReviewCard_pkey" PRIMARY KEY ("ownerId","id")
);

-- CreateTable
CREATE TABLE "ReviewAttempt" (
    "ownerId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "studyDate" DATE NOT NULL,
    "rating" "Rating" NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewAttempt_pkey" PRIMARY KEY ("ownerId","eventId")
);

-- CreateIndex
CREATE INDEX "Goal_ownerId_archived_createdAt_idx" ON "Goal"("ownerId", "archived", "createdAt");

-- CreateIndex
CREATE INDEX "ProgressEvent_ownerId_studyDate_idx" ON "ProgressEvent"("ownerId", "studyDate");

-- CreateIndex
CREATE INDEX "ReviewCard_ownerId_due_idx" ON "ReviewCard"("ownerId", "due");

-- AddForeignKey
ALTER TABLE "Preferences" ADD CONSTRAINT "Preferences_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Availability" ADD CONSTRAINT "Availability_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DateOverride" ADD CONSTRAINT "DateOverride_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Leave" ADD CONSTRAINT "Leave_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Goal" ADD CONSTRAINT "Goal_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Milestone" ADD CONSTRAINT "Milestone_ownerId_goalId_fkey" FOREIGN KEY ("ownerId", "goalId") REFERENCES "Goal"("ownerId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_ownerId_goalId_fkey" FOREIGN KEY ("ownerId", "goalId") REFERENCES "Goal"("ownerId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_ownerId_goalId_milestoneId_fkey" FOREIGN KEY ("ownerId", "goalId", "milestoneId") REFERENCES "Milestone"("ownerId", "goalId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dependency" ADD CONSTRAINT "Dependency_ownerId_taskId_fkey" FOREIGN KEY ("ownerId", "taskId") REFERENCES "Task"("ownerId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dependency" ADD CONSTRAINT "Dependency_ownerId_prerequisiteId_fkey" FOREIGN KEY ("ownerId", "prerequisiteId") REFERENCES "Task"("ownerId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanVersion" ADD CONSTRAINT "PlanVersion_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allocation" ADD CONSTRAINT "Allocation_ownerId_version_fkey" FOREIGN KEY ("ownerId", "version") REFERENCES "PlanVersion"("ownerId", "version") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allocation" ADD CONSTRAINT "Allocation_ownerId_taskId_fkey" FOREIGN KEY ("ownerId", "taskId") REFERENCES "Task"("ownerId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgressEvent" ADD CONSTRAINT "ProgressEvent_ownerId_taskId_fkey" FOREIGN KEY ("ownerId", "taskId") REFERENCES "Task"("ownerId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewCard" ADD CONSTRAINT "ReviewCard_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewCard" ADD CONSTRAINT "ReviewCard_ownerId_taskId_fkey" FOREIGN KEY ("ownerId", "taskId") REFERENCES "Task"("ownerId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewAttempt" ADD CONSTRAINT "ReviewAttempt_ownerId_cardId_fkey" FOREIGN KEY ("ownerId", "cardId") REFERENCES "ReviewCard"("ownerId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
