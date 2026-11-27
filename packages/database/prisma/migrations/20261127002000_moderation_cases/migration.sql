CREATE TABLE "ModerationCase" (
  "id" TEXT NOT NULL,
  "caseNumber" SERIAL NOT NULL,
  "guildId" TEXT NOT NULL,
  "targetId" TEXT NOT NULL,
  "moderatorId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "reason" TEXT,
  "durationSeconds" INTEGER,
  "expiresAt" TIMESTAMP(3),
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ModerationCase_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ModerationCase_guildId_caseNumber_key" ON "ModerationCase"("guildId","caseNumber");
CREATE INDEX "ModerationCase_guildId_targetId_createdAt_idx" ON "ModerationCase"("guildId","targetId","createdAt");
CREATE INDEX "ModerationCase_guildId_action_createdAt_idx" ON "ModerationCase"("guildId","action","createdAt");
ALTER TABLE "ModerationCase" ADD CONSTRAINT "ModerationCase_guildId_fkey"
  FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
