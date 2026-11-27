# NEXORA
**One Bot. Infinite Possibilities.**

A free, Discord-only modular bot built with TypeScript, Discord.js, PostgreSQL, Prisma and Redis. This README lists implemented functionality, not future plans.

## Implemented
- **Foundation:** command/event loaders, slash registration, PostgreSQL/Prisma, Redis, structured logs, graceful shutdown, Docker/CI, `/ping`, dynamic `/help`.
- **Owner and server admin:** private `/owner panel`, stats, server list, audit, maintenance toggle; per-guild `/admin` setup/panel, user/role assignments, granular grants, logs and confirmed reset.
- **Security baseline:** per-guild anti-nuke monitor for channel/role deletion, member bans, dangerous role permission additions and webhook update signals; audit actor matching, trusted users, thresholds, incident records and alerts. Alert-only, no auto-punishment or lockdown.
- **Moderation:** ban/unban/kick/timeout/untimeout/warn/warnings/purge/slowmode/lock/unlock/modlogs; DB cases and optional case logs.
- **Tickets:** private channels, duplicate prevention, staff claim, owner/staff close, reopen, participant management, optional transcript.
- **Community:** welcome/goodbye, safe auto-role, suggestions/votes, polls, announcements, per-server XP, levels/rank/leaderboard.
- **Virtual economy:** per-server balances, daily/work cooldowns, atomic transfers, collectible shop, inventory and ledger. No purchases or cash-out.
- **Games:** rock-paper-scissors and ephemeral trivia. No wagers or rewards.
- **Utilities:** bot/server/user info, avatar, uptime and configurable embeds.

## Setup
Node.js 20+, pnpm 9+, PostgreSQL 16+, Redis 7+, Discord application.

```bash
cp .env.example .env
# Configure DISCORD_TOKEN, CLIENT_ID, OWNER_IDS, DATABASE_URL, REDIS_URL
pnpm install
docker compose up -d postgres redis
pnpm prisma:generate
pnpm db:migrate
pnpm --filter @nexora/bot deploy:commands
pnpm dev
```

Set `DEV_GUILD_ID` for quick command updates.

## Optional Gateway intents
- `ENABLE_GUILD_MEMBERS=true`: privileged Server Members Intent for welcome/goodbye/auto-role.
- `ENABLE_MESSAGE_XP=true`: Guild Messages intent for message XP.
- `ENABLE_MESSAGE_CONTENT=true`: privileged Message Content Intent for transcript export.

Grant View Audit Log for anti-nuke actor attribution; relevant moderation permissions for mod tools; Manage Channels for ticket creation.

## Safety boundary
Global owner IDs bypass NEXORA application permission checks, not Discord permissions, role hierarchy or platform limits. Guild data is isolated. There are no paid features or commercial dashboard. Anti-nuke is off by default and alert-only; no bot can guarantee complete protection.

## AI assistant (initial release)
- `/ask` provides a one-off private AI answer without storing conversation history.
- `/ai chat` keeps a short, private conversation per user and server.
- `/ai summarize` summarizes supplied text without storing it as conversation history.
- `/ai clear` deletes your saved history for the current server.
- `/ai settings` lets a guild owner or authorized admin enable/disable AI and set a per-user daily request limit.
- AI is disabled globally and per server by default. Configure `AI_ENABLED=true`, `AI_BASE_URL`, `AI_MODEL`, and `AI_API_KEY` (if required) for an OpenAI-compatible endpoint. The default URL points to a local Ollama-compatible API. NEXORA has no paid tier; external providers may charge separately.

## Still planned
Automated containment and lockdown, configuration snapshots/recovery, reaction roles, giveaways, scheduled automations and worker queues remain unfinished.
