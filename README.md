# NEXORA
**One Bot. Infinite Possibilities.**

NEXORA is a free, Discord-only modular bot. This commit implements **Phase 1 foundation**; it does not claim the later modules are complete.

## Phase 1 implemented
- TypeScript pnpm monorepo.
- Discord.js v14 startup with the minimum `Guilds` intent.
- Dynamic command and event loaders, slash-command deployment.
- Owner-first application authorization using `OWNER_IDS` (default: `1131248987173814336`).
- Guild-scoped admin identities and granular permissions in PostgreSQL.
- Prisma ORM, Redis connectivity, structured logging and graceful shutdown.
- Real `/ping` and `/help` commands.
- Unit tests, CI workflow, Dockerfile and Docker Compose.

Not yet implemented: owner panel/commands, admin management UI, anti-nuke detection/containment/recovery, moderation, tickets, economy, games, AI and automations. These belong to subsequent phases.

## Requirements
Node.js 20+, pnpm 9+, PostgreSQL 16+, Redis 7+, and a Discord application/bot.

## Setup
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

For fast command iteration set `DEV_GUILD_ID`. Otherwise the deploy script registers global commands, which may take time to propagate.

## Docker
Set a strong `POSTGRES_PASSWORD` in your environment and configure `.env`, then:
```bash
docker compose up -d --build
```
Database and Redis ports are not published to the host.

## Discord configuration
Invite the bot with the `bot` and `applications.commands` OAuth scopes. Phase 1 only requests the `Guilds` Gateway intent. Future features that require privileged intents or additional bot permissions must document them before activation.

## Authorization boundary
The configured global owner bypasses NEXORA application-level access checks. This never bypasses Discord API permissions, hierarchy, guild ownership rules or platform restrictions. Guild admin records are scoped to one guild; no server admin is a global bot owner. Component sessions must validate the interacting user.

## Anti-nuke disclaimer
No Discord bot can guarantee that a server cannot be nuked. Discord API/audit-log delays, rate limits, bot role hierarchy and compromised high-privilege accounts are real constraints. Phase 1 is **not** an active anti-nuke system. Defensive monitoring, conservative containment and supported recovery tooling are later Phase 3 work.
