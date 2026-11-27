# NEXORA
**One Bot. Infinite Possibilities.**

A free, Discord-only modular bot built with TypeScript, Discord.js, PostgreSQL, Prisma and Redis. Implemented features are listed accurately; planned features are not advertised as complete.

## Implemented
- **Foundation:** dynamic command/event loaders, slash registration, PostgreSQL/Prisma, Redis, structured logs, graceful shutdown, Docker/CI, `/ping`, `/help`.
- **Owner and server admin:** private `/owner panel`, stats, server list, audit, maintenance toggle; per-guild `/admin` setup/panel, user/role assignments, granular grants, logs and confirmed reset.
- **Security baseline:** per-guild anti-nuke monitor for channel/role deletion, member bans, dangerous role permission additions and webhook update signals; audit actor matching, trusted users, thresholds, incident records and alerts. Alert-only; no automated punishment or lockdown.
- **Moderation:** ban/unban/kick/timeout/untimeout/warn/warnings/purge/slowmode/lock/unlock/modlogs; DB cases and optional case log channel.
- **Tickets:** private channels, duplicate ticket prevention, staff claim, owner/staff close, reopen, participant management and optional transcript export.
- **Community:** welcome/goodbye templates, safe auto-role, suggestions/votes, button polls, announcements, per-server message XP, levels/rank/leaderboard.
- **Virtual economy:** guild-scoped wallets, daily/work cooldowns, atomic transfers, collectible shop, inventory, transaction ledger and leaderboard. No purchases or cash-out.
- **Games:** rock-paper-scissors and ephemeral trivia buttons. No wagers or real-world rewards.

## Requirements and setup
Node.js 20+, pnpm 9+, PostgreSQL 16+, Redis 7+ and a Discord bot application.

```bash
cp .env.example .env
# Set DISCORD_TOKEN, CLIENT_ID, OWNER_IDS, DATABASE_URL and REDIS_URL
pnpm install
docker compose up -d postgres redis
pnpm prisma:generate
pnpm db:migrate
pnpm --filter @nexora/bot deploy:commands
pnpm dev
```

Set `DEV_GUILD_ID` for quick slash-command iteration.

## Optional Discord intents
- `ENABLE_GUILD_MEMBERS=true`: requires privileged Server Members Intent for welcome/goodbye/auto-role.
- `ENABLE_MESSAGE_XP=true`: requests non-privileged Guild Messages for message XP.
- `ENABLE_MESSAGE_CONTENT=true`: requires privileged Message Content Intent for ticket transcript exports.

Grant View Audit Log for security actor matching. Moderation needs relevant bot permissions and hierarchy. Ticket channel setup needs Manage Channels and permission overwrite rights.

## Authorization and safety
Global owner IDs bypass NEXORA application-level permission checks, but cannot bypass Discord permissions, bot hierarchy, guild ownership or platform limitations. Server data is guild-scoped. No premium/payment features or commercial dashboard exist. Anti-nuke monitoring defaults disabled, is alert-only, and cannot guarantee total protection.

## Still planned
Automated containment and lockdown, configuration snapshots/recovery, reaction roles, giveaways, AI assistant, scheduled automations and dedicated worker queues are not yet implemented.
