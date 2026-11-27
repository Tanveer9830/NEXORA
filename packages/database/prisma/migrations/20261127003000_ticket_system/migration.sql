ALTER TABLE "GuildSettings"
  ADD COLUMN "ticketCategoryId" TEXT,
  ADD COLUMN "ticketStaffRoleId" TEXT,
  ADD COLUMN "ticketLogChannelId" TEXT;

CREATE TABLE "Ticket" (
  "id" TEXT NOT NULL,
  "guildId" TEXT NOT NULL,
  "channelId" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'General',
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "claimedBy" TEXT,
  "closedBy" TEXT,
  "closeReason" TEXT,
  "closedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Ticket_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Ticket_channelId_key" ON "Ticket"("channelId");
CREATE INDEX "Ticket_guildId_ownerId_status_idx" ON "Ticket"("guildId","ownerId","status");
CREATE INDEX "Ticket_guildId_status_createdAt_idx" ON "Ticket"("guildId","status","createdAt");
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_guildId_fkey"
  FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
