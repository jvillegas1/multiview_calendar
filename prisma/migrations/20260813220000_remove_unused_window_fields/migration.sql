-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_MultiviewWindow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dayId" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "startTime" TEXT,
    "endTime" TEXT,
    "multiviewOutput" TEXT,
    "noMultiview" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "MultiviewWindow_dayId_fkey" FOREIGN KEY ("dayId") REFERENCES "Day" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_MultiviewWindow" ("id", "dayId", "region", "startTime", "endTime", "multiviewOutput", "noMultiview", "createdAt", "updatedAt")
SELECT "id", "dayId", "region", "startTime", "endTime", "multiviewOutput", "noMultiview", "createdAt", "updatedAt" FROM "MultiviewWindow";
DROP TABLE "MultiviewWindow";
ALTER TABLE "new_MultiviewWindow" RENAME TO "MultiviewWindow";
CREATE UNIQUE INDEX "MultiviewWindow_dayId_region_multiviewOutput_key" ON "MultiviewWindow"("dayId", "region", "multiviewOutput");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
