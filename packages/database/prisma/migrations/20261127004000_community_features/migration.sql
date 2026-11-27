ALTER TABLE "GuildSettings"
  ADD COLUMN "welcomeChannelId" TEXT,
  ADD COLUMN "welcomeMessage" TEXT,
  ADD COLUMN "goodbyeChannelId" TEXT,
  ADD COLUMN "goodbyeMessage" TEXT,
  ADD COLUMN "autoRoleId" TEXT,
  ADD COLUMN "suggestionChannelId" TEXT;

CREATE TABLE "CommunitySuggestion" (
  "id" TEXT NOT NULL, "guildId" TEXT NOT NULL, "authorId" TEXT NOT NULL, "channelId" TEXT NOT NULL,
  "messageId" TEXT, "content" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'PENDING',
  "upvotes" INTEGER NOT NULL DEFAULT 0, "downvotes" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CommunitySuggestion_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CommunitySuggestion_guildId_status_createdAt_idx" ON "CommunitySuggestion"("guildId","status","createdAt");
CREATE INDEX "CommunitySuggestion_guildId_authorId_createdAt_idx" ON "CommunitySuggestion"("guildId","authorId","createdAt");
ALTER TABLE "CommunitySuggestion" ADD CONSTRAINT "CommunitySuggestion_guildId_fkey"
 FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SuggestionVote" (
 "id" TEXT NOT NULL,"suggestionId" TEXT NOT NULL,"userId" TEXT NOT NULL,"value" INTEGER NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "SuggestionVote_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SuggestionVote_suggestionId_userId_key" ON "SuggestionVote"("suggestionId","userId");
CREATE INDEX "SuggestionVote_userId_idx" ON "SuggestionVote"("userId");
ALTER TABLE "SuggestionVote" ADD CONSTRAINT "SuggestionVote_suggestionId_fkey"
 FOREIGN KEY ("suggestionId") REFERENCES "CommunitySuggestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "CommunityPoll" (
 "id" TEXT NOT NULL,"guildId" TEXT NOT NULL,"creatorId" TEXT NOT NULL,"channelId" TEXT NOT NULL,"messageId" TEXT,
 "question" TEXT NOT NULL,"options" JSONB NOT NULL,"status" TEXT NOT NULL DEFAULT 'OPEN',"endsAt" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "CommunityPoll_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CommunityPoll_guildId_status_createdAt_idx" ON "CommunityPoll"("guildId","status","createdAt");
ALTER TABLE "CommunityPoll" ADD CONSTRAINT "CommunityPoll_guildId_fkey"
 FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "PollVote" (
 "id" TEXT NOT NULL,"pollId" TEXT NOT NULL,"userId" TEXT NOT NULL,"optionIndex" INTEGER NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "PollVote_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PollVote_pollId_userId_key" ON "PollVote"("pollId","userId");
CREATE INDEX "PollVote_userId_idx" ON "PollVote"("userId");
ALTER TABLE "PollVote" ADD CONSTRAINT "PollVote_pollId_fkey"
 FOREIGN KEY ("pollId") REFERENCES "CommunityPoll"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "XpProfile" (
 "id" TEXT NOT NULL,"guildId" TEXT NOT NULL,"userId" TEXT NOT NULL,"xp" INTEGER NOT NULL DEFAULT 0,
 "level" INTEGER NOT NULL DEFAULT 0,"messages" INTEGER NOT NULL DEFAULT 0,
 "updatedAt" TIMESTAMP(3) NOT NULL,CONSTRAINT "XpProfile_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "XpProfile_guildId_userId_key" ON "XpProfile"("guildId","userId");
CREATE INDEX "XpProfile_guildId_xp_idx" ON "XpProfile"("guildId","xp");
ALTER TABLE "XpProfile" ADD CONSTRAINT "XpProfile_guildId_fkey"
 FOREIGN KEY ("guildId") REFERENCES "Guild"("id") ON DELETE CASCADE ON UPDATE CASCADE;
