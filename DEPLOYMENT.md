# NEXORA deployment

## Ubuntu VPS with Docker Compose
1. Install Docker Engine and the Docker Compose plugin.
2. Clone this repository.
3. Copy `.env.example` to `.env`.
4. Set `DISCORD_TOKEN`, `CLIENT_ID`, `OWNER_IDS` and a strong `POSTGRES_PASSWORD`.
5. Run `docker compose up -d --build`.
6. View logs with `docker compose logs -f bot`.

PostgreSQL and Redis are on a private Compose network and do not publish ports to the host. Back up the `postgres_data` volume using a tested PostgreSQL backup process, and verify restore procedures regularly.

## Pterodactyl
Use a maintained Node.js 22 container/egg with a persistent server directory. Configure environment variables from `.env.example` in the panel. Supply PostgreSQL and Redis endpoints reachable from the server container on a private network.

Install command:
```bash
corepack enable && pnpm install --no-frozen-lockfile
```
Startup command:
```bash
pnpm prisma:generate && pnpm --recursive --if-present build && pnpm db:migrate && pnpm --filter @nexora/bot start
```
Set the working directory to the repository root and configure the panel restart policy. Keep secrets in panel environment settings.

## Discord application
1. Create a Discord application and add a bot.
2. Set `DISCORD_TOKEN`, `CLIENT_ID` and `OWNER_IDS` in the environment.
3. Invite with the `bot` and `applications.commands` OAuth scopes.
4. Register commands with `pnpm --filter @nexora/bot deploy:commands`; set `DEV_GUILD_ID` for development.
5. Current Gateway intents are `Guilds`, `GuildModeration`, and `GuildWebhooks`. Enable privileged **Message Content Intent** in the Developer Portal only when `ENABLE_MESSAGE_CONTENT=true` is required for ticket transcripts.
6. Grant **View Audit Log** for security actor attribution. Moderation commands need their corresponding Discord permissions. Ticket channel creation needs **Manage Channels**.

## Ticket setup
A server manager runs `/ticket setup` with a category, optional support role and optional log channel, then `/ticket panel` in a public channel. The bot creates private ticket channels with permission overwrites. Ticket transcripts include only the latest 100 messages and require Message Content intent enabled in both bot configuration and the Developer Portal.

## Safe operation
- Never commit `.env` or publish bot tokens.
- Use strong unique database credentials and restricted database access.
- Maintain encrypted off-host backups and test restoration.
- Keep the bot's role below trusted staff roles.
- Test in a private Discord server before inviting the bot to a production community.
