-- CreateTable
CREATE TABLE "Competition" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "phase" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Matchday" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "number" INTEGER NOT NULL,
    "competitionId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Matchday_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "Competition" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Day" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dayNumber" INTEGER NOT NULL,
    "date" DATETIME NOT NULL,
    "matchdayId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Day_matchdayId_fkey" FOREIGN KEY ("matchdayId") REFERENCES "Matchday" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MultiviewWindow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "region" TEXT NOT NULL,
    "startTime" TEXT,
    "endTime" TEXT,
    "multiviewOutput" TEXT,
    "boxCount" INTEGER NOT NULL DEFAULT 0,
    "inflowId" TEXT,
    "noMultiview" BOOLEAN NOT NULL DEFAULT false,
    "dayId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "MultiviewWindow_dayId_fkey" FOREIGN KEY ("dayId") REFERENCES "Day" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Box" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "boxNumber" INTEGER NOT NULL,
    "source" TEXT,
    "game" TEXT,
    "inflowId" TEXT,
    "mobiiId" TEXT,
    "windowId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Box_windowId_fkey" FOREIGN KEY ("windowId") REFERENCES "MultiviewWindow" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Competition_name_key" ON "Competition"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Matchday_competitionId_number_key" ON "Matchday"("competitionId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "Day_matchdayId_dayNumber_key" ON "Day"("matchdayId", "dayNumber");

-- CreateIndex
CREATE UNIQUE INDEX "MultiviewWindow_dayId_region_multiviewOutput_key" ON "MultiviewWindow"("dayId", "region", "multiviewOutput");

-- CreateIndex
CREATE UNIQUE INDEX "Box_windowId_boxNumber_key" ON "Box"("windowId", "boxNumber");
