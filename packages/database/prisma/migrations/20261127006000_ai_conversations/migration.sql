CREATE TABLE "AiConversation" (
 "id" TEXT NOT NULL,"guildId" TEXT NOT NULL,"userId" TEXT NOT NULL,
 "messages" JSONB NOT NULL DEFAULT '[]'::jsonb,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "AiConversation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AiConversation_guildId_userId_key" ON "AiConversation"("guildId","userId");
CREATE INDEX "AiConversation_guildId_updatedAt_idx" ON "AiConversation"("guildId","updatedAt");
ALTER TABLE "AiConversation" ADD CONSTRAINT "AiConversation_guildId_fkey"
 FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "AiUsage" (
 "id" TEXT NOT NULL,"guildId" TEXT NOT NULL,"userId" TEXT NOT NULL,
 "dayKey" TEXT NOT NULL,"requests" INTEGER NOT NULL DEFAULT 0,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "AiUsage_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AiUsage_guildId_userId_dayKey_key" ON "AiUsage"("guildId","userId","dayKey");
CREATE INDEX "AiUsage_guildId_dayKey_idx" ON "AiUsage"("guildId","dayKey");
ALTER TABLE "AiUsage" ADD CONSTRAINT "AiUsage_guildId_fkey"
 FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
