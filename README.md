# NEXORA
**One Bot. Infinite Possibilities.**

NEXORA is a free, Discord-only modular bot. This commit implements **Phase 1 foundation**; it does not claim the later modules are complete.

## Phase 1 implemented
- TypeScript pnpm monorepo.
- Discord.js v14 client with the minimum `Guilds` intent.
- Dynamic command and event loaders; slash-command deployment.
- Owner-first authorization using `OWNER_IDS` (default: `1131248987173814336`).
- Guild-scoped admin identities and granular permissions in PostgreSQL.
- Prisma ORM, Redis connectivity, structured logging and graceful shutdown.
- Real `/ping` and `/help` commands.
- Unit tests, CI workflow, Docker Compose and Pterodactyl startup notes.

Not yet implemented: owner panel/commands, admin management UI, anti-nuke detection/containment/recovery, moderation, tickets, economy, games, AI and automations. These belong to subsequent phases.

## Quick start
Requirements: Node.js 20+, pnpm 9+, PostgreSQL 16+, Redis 7+, and a Discord application/bot.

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

For quick command iteration set `DEV_GUILD_ID`. Otherwise global slash commands may take time to propagate.

## Docker
Set a strong `POSTGRES_PASSWORD` in `.env`, configure the Discord secrets, then run:
```bash
docker compose up -d --build
```
PostgreSQL and Redis are on an internal Compose network and are not published to the host.

For Pterodactyl and Ubuntu setup, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Discord setup
Create an application in the Discord Developer Portal, add a bot, then invite it with the `bot` and `applications.commands` OAuth scopes. Phase 1 requests only the `Guilds` Gateway intent and does not require privileged intents.

## Authorization boundary
The configured global owner bypasses NEXORA application-level command access checks. This does **not** bypass Discord API permissions, role hierarchy, guild ownership rules or platform restrictions. Guild administrator records are scoped to one guild; server admins cannot become global bot owners. Future component sessions must validate the interacting user independently.

## Anti-nuke disclaimer
No Discord bot can guarantee that a server cannot be nuked. Discord API/audit-log delays, rate limits, bot role hierarchy and compromised high-privilege accounts are real constraints. Phase 1 is **not** an active anti-nuke system. Defensive monitoring, conservative containment and supported recovery tooling are later Phase 3 work.
