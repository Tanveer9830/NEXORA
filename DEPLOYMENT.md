# NEXORA deployment (Phase 1)

## Ubuntu VPS with Docker Compose

1. Install Docker Engine and the Docker Compose plugin.
2. Clone this repository.
3. Copy `.env.example` to `.env`.
4. Set `DISCORD_TOKEN`, `CLIENT_ID`, `OWNER_IDS`, and a strong `POSTGRES_PASSWORD`.
5. Run `docker compose up -d --build`.
6. View logs with `docker compose logs -f bot`.

PostgreSQL and Redis are on a private Compose network and do not publish ports to the host. Back up the `postgres_data` volume regularly using a tested PostgreSQL backup process. Protect the backup location and encryption keys.

## Pterodactyl

Use a maintained Node.js 22 container/egg with a persistent server directory. Configure the environment variables from `.env.example` in the panel. Supply PostgreSQL and Redis endpoints reachable from the server container; do not expose either service publicly without a secure private network.

Install command:
```bash
corepack enable && pnpm install --no-frozen-lockfile
```

Startup command:
```bash
pnpm prisma:generate && pnpm --recursive --if-present build && pnpm db:migrate && pnpm --filter @nexora/bot start
```

Set the bot's working directory to the repository root. Configure the panel's restart policy to restart on process failure. Keep secrets in the panel's environment settings, not in files committed to Git.

## Register Discord commands

For development, set `DEV_GUILD_ID` to a test server ID, then run:
```bash
pnpm --filter @nexora/bot deploy:commands
```

Remove `DEV_GUILD_ID` to register global commands. Global command propagation can take time.

## Actual Phase 1 permissions/intents

The bot currently requests only the `Guilds` Gateway intent and does not need privileged intents for its implemented slash commands. It does not need Discord's Administrator permission for Phase 1. Future moderation and security modules must specify their own least-privilege permission requirements and any privileged Gateway intents.

## Safe operation

- Never commit `.env` or publish a bot token.
- Use strong unique database credentials.
- Restrict shell, database and panel access.
- Confirm database backups can actually be restored.
- Remember that this release does not yet implement anti-nuke detection or containment.
