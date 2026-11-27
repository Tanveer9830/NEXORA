CREATE TABLE "SecuritySettings" (
  "id" TEXT NOT NULL,
  "guildId" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "responseMode" TEXT NOT NULL DEFAULT 'ALERT',
  "alertChannelId" TEXT,
  "windowSeconds" INTEGER NOT NULL DEFAULT 10,
  "thresholds" JSONB NOT NULL DEFAULT '{"channelDelete":3,"roleDelete":2,"memberBan":5,"dangerousRoleUpdate":2}',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SecuritySettings_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SecuritySettings_guildId_key" ON "SecuritySettings"("guildId");
ALTER TABLE "SecuritySettings" ADD CONSTRAINT "SecuritySettings_guildId_fkey"
  FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "TrustedUser" (
  "id" TEXT NOT NULL,
  "guildId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "addedBy" TEXT NOT NULL,
  "reason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TrustedUser_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "TrustedUser_guildId_userId_key" ON "TrustedUser"("guildId","userId");
CREATE INDEX "TrustedUser_userId_idx" ON "TrustedUser"("userId");
ALTER TABLE "TrustedUser" ADD CONSTRAINT "TrustedUser_guildId_fkey"
  FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SecurityIncident" (
  "id" TEXT NOT NULL,
  "guildId" TEXT NOT NULL,
  "incidentKey" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "actorId" TEXT,
  "riskScore" INTEGER NOT NULL,
  "eventCount" INTEGER NOT NULL DEFAULT 1,
  "summary" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SecurityIncident_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SecurityIncident_guildId_incidentKey_key" ON "SecurityIncident"("guildId","incidentKey");
CREATE INDEX "SecurityIncident_guildId_status_createdAt_idx" ON "SecurityIncident"("guildId","status","createdAt");
CREATE INDEX "SecurityIncident_actorId_createdAt_idx" ON "SecurityIncident"("actorId","createdAt");
ALTER TABLE "SecurityIncident" ADD CONSTRAINT "SecurityIncident_guildId_fkey"
  FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SecurityEvent" (
  "id" TEXT NOT NULL,
  "guildId" TEXT NOT NULL,
  "incidentId" TEXT,
  "eventType" TEXT NOT NULL,
  "actorId" TEXT,
  "targetId" TEXT,
  "trusted" BOOLEAN NOT NULL DEFAULT false,
  "riskScore" INTEGER NOT NULL DEFAULT 0,
  "auditEntryId" TEXT,
  "details" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SecurityEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SecurityEvent_guildId_createdAt_idx" ON "SecurityEvent"("guildId","createdAt");
CREATE INDEX "SecurityEvent_guildId_eventType_createdAt_idx" ON "SecurityEvent"("guildId","eventType","createdAt");
CREATE INDEX "SecurityEvent_actorId_createdAt_idx" ON "SecurityEvent"("actorId","createdAt");
ALTER TABLE "SecurityEvent" ADD CONSTRAINT "SecurityEvent_guildId_fkey"
  FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SecurityEvent" ADD CONSTRAINT "SecurityEvent_incidentId_fkey"
  FOREIGN KEY ("incidentId") REFERENCES "SecurityIncident"("id") ON DELETE SET NULL ON UPDATE CASCADE;
