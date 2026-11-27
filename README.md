# NEXORA
**One Bot. Infinite Possibilities.**

NEXORA is a free, Discord-only modular bot. It is being implemented in verified phases; this repository documents what is actually available rather than advertising unfinished features.

## Implemented so far

### Phase 1 — foundation
- TypeScript pnpm monorepo with Discord.js.
- Dynamic command and event loaders; command registration.
- Owner-first authorization using `OWNER_IDS` (defaults to `1131248987173814336`).
- PostgreSQL + Prisma, Redis, structured logging and graceful shutdown.
- `/ping`, `/help`; Docker Compose, CI and deployment notes.

### Phase 2 — permissions and owner controls
- Private `/owner panel`, `/owner stats`, `/owner servers`, `/owner audit`, `/owner maintenance`.
- Server-scoped `/admin setup`, `/admin panel`, add/remove user and role, granular permission grants, list, logs and confirmed reset.
- Admin management requires the guild owner, Discord Manage Server permission, or an explicitly delegated NEXORA `admin.manage` permission.
- Component interactions re-check the user/session and applicable authority.

### Phase 3 — defensive monitoring baseline
- Per-guild anti-nuke enable/disable and configurable burst thresholds.
- Audit-log actor attribution for channel deletes, role deletes, bans and dangerous role permission additions.
- Webhook configuration activity recorded as an unattributed signal because the gateway event does not identify its actor.
- Redis burst counters, trusted-user suppression, risk scores, idempotent incident records and configured alert channel.
- `/security whitelist add/remove/list/check` and `/antinuke status/thresholds/logs/incidents/test`.

## Not yet implemented
Automated containment/lockdown, configuration snapshots and restore workflows, full moderation, welcome/community, tickets, economy, games, leveling, AI, scheduled automation, full owner command catalog, and background worker queues remain future phases. Phase 3 alerts only: it does not automatically ban, kick, remove roles, or lock down a server.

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

For quick command iteration set `DEV_GUILD_ID`; otherwise global command propagation may take time.

## Discord configuration
Invite the bot with the `bot` and `applications.commands` OAuth scopes. Current monitored events request Gateway intents `Guilds`, `GuildModeration` and `GuildWebhooks`; none are privileged intents. For actor attribution, grant the bot **View Audit Log**. For alerts, grant **View Channel**, **Send Messages** and **Embed Links** only in the configured alert channel. Keep the bot's role below trusted staff roles and only above roles it is expected to manage in future moderation phases.

## Permission boundary
Global owner IDs bypass NEXORA application-level access checks, but cannot bypass Discord API permissions, role hierarchy, guild ownership rules or platform restrictions. Guild admin and trusted-user records are scoped by the internal guild key. A trusted user only suppresses anti-nuke incident thresholds; it does not receive Discord permissions or bot-owner authority.

## Anti-nuke limitations
No Discord bot can guarantee a server cannot be nuked. Audit logs can be delayed or unavailable, bot role hierarchy and API rate limits constrain action, and compromised high-privilege accounts may act faster than a bot. NEXORA defaults anti-nuke monitoring to disabled until a guild manager enables it. The current security response is monitoring and alerting only.
