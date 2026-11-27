# NEXORA deployment

## Ubuntu VPS with Docker Compose
1. Install Docker Engine and the Docker Compose plugin.
2. Clone this repository.
3. Copy `.env.example` to `.env`.
4. Set `DISCORD_TOKEN`, `CLIENT_ID`, `OWNER_IDS`, and a strong `POSTGRES_PASSWORD`.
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
Set the working directory to the repository root and configure the panel's restart policy. Keep all secrets in panel environment settings.

## Discord application
1. Create a Discord application and add a bot.
2. Set `DISCORD_TOKEN`, `CLIENT_ID` and `OWNER_IDS` in the environment.
3. Invite it using the `bot` and `applications.commands` OAuth scopes.
4. Register slash commands with `pnpm --filter @nexora/bot deploy:commands`. Set `DEV_GUILD_ID` for a development guild.
5. Current Gateway intents are `Guilds`, `GuildModeration`, and `GuildWebhooks`. These are not privileged intents.
6. Grant **View Audit Log** for security actor attribution. Grant **View Channel**, **Send Messages**, and **Embed Links** only in the configured NEXORA alert channel.

## Anti-nuke configuration
Monitoring is off by default. A guild owner, Discord Manage Server administrator, or NEXORA admin explicitly granted `security.manage` can run `/antinuke enable`. The bot can only attribute actors when Discord audit logs are visible and the matching audit entry is available. Configure thresholds to match normal activity in that server.

The current release detects and alerts; it does not automatically punish actors or execute emergency lockdown. There is no guarantee against all attacks, especially actions by compromised high-privilege users or actions the bot cannot observe.

## Safe operation
- Never commit `.env` or publish bot tokens.
- Use strong unique database credentials and restricted database access.
- Maintain encrypted off-host backups.
- Keep the bot role below trusted staff roles.
- Test in a private Discord server before inviting the bot to a production community.
- Review the exact Discord permissions needed before granting any additional permissions.
