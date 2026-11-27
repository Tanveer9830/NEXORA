# NEXORA
**One Bot. Infinite Possibilities.**

NEXORA is a free, Discord-only modular bot. This repository is developed in verified phases and documents implemented functionality honestly.

## Implemented

### Phase 1 — foundation
- TypeScript pnpm monorepo, Discord.js, dynamic command/event loaders and command registration.
- Owner-first authorization using `OWNER_IDS` (defaults to `1131248987173814336`).
- PostgreSQL + Prisma, Redis, structured logging, graceful shutdown, Docker and CI.
- `/ping` and `/help`.

### Phase 2 — permission and owner controls
- Private `/owner panel`, statistics, server list, audit view and maintenance toggle.
- Per-guild `/admin` setup, panel, user/role assignments, granular grants, list, admin logs and confirmed reset.
- Server moderation log-channel configuration.
- Component interactions re-check the invoking user/session and current authority.

### Phase 3 — defensive security baseline
- Per-guild anti-nuke monitoring, burst thresholds, audit-log actor attribution, trusted-user list, risk scores, incident/event records and security alerts.
- Monitors supported channel/role deletions, bans, dangerous role permission additions and webhook configuration activity.
- `/antinuke` configuration/status/logs/incidents/test and `/security whitelist` commands.
- Alert-only response. No automated punishment or lockdown is enabled.

### Phase 4 — moderation core
- `/ban`, `/unban`, `/kick`, `/timeout`, `/untimeout`, `/warn`, `/warnings`, `/purge`, `/slowmode`, `/lock`, `/unlock`, `/modlogs`.
- Discord bot-permission checks and bot role-hierarchy protections.
- Moderation case records, reason, staff, target, duration and optional log-channel embeds.

## Not yet implemented
Automatic anti-nuke containment/lockdown, configuration snapshots and restore workflows, welcome/community, reaction roles, suggestions, giveaways, tickets, economy, games, XP/leveling, AI, scheduled automation, background queues, and the full owner command catalog remain future phases.

## Requirements and setup
Node.js 20+, pnpm 9+, PostgreSQL 16+, Redis 7+ and a Discord application/bot.

```bash
cp .env.example .env
# Fill DISCORD_TOKEN, CLIENT_ID and infrastructure URLs
pnpm install
docker compose up -d postgres redis
pnpm prisma:generate
pnpm db:migrate
pnpm --filter @nexora/bot deploy:commands
pnpm dev
```

Set `DEV_GUILD_ID` for quick command iteration. Without it, global slash command propagation may take time.

## Discord setup and permissions
Invite the bot with `bot` and `applications.commands` OAuth scopes. Gateway intents currently requested: `Guilds`, `GuildModeration`, and `GuildWebhooks`. These are not privileged intents.

For security actor attribution, grant **View Audit Log**. For security alerts, grant **View Channel**, **Send Messages** and **Embed Links** in the alert destination. Moderation actions require the relevant bot permissions (Ban Members, Kick Members, Moderate Members, Manage Messages or Manage Channels) and the bot's highest role must be above its target.

## Authorization boundary
Global owner IDs bypass NEXORA's application-level permission checks, but do not bypass Discord API permissions, bot role hierarchy, guild ownership protections or Discord platform rules. Server admin and trusted-user data is isolated by guild. Trusted users receive no Discord permissions and no bot-owner authority.

## Anti-nuke limitations
No Discord bot can guarantee a server cannot be nuked. Audit logs may be delayed/unavailable, high-privilege accounts may act faster than the bot, and API/role hierarchy limits are real. Anti-nuke monitoring defaults to disabled and currently alerts only.
