# NEXORA deployment

## Docker Compose on Ubuntu
Install Docker Engine and Compose, clone the repository, copy `.env.example` to `.env`, configure credentials and a strong database password, then run `docker compose up -d --build`. Inspect with `docker compose logs -f bot`.

PostgreSQL and Redis stay on the private Compose network. Back up PostgreSQL off-host and test restore.

## Pterodactyl
Use a Node.js 22 egg and persistent server directory. Configure `.env.example` values in the panel. PostgreSQL and Redis must be reachable privately.

Install: `corepack enable && pnpm install --no-frozen-lockfile`

Startup: `pnpm prisma:generate && pnpm --recursive --if-present build && pnpm db:migrate && pnpm --filter @nexora/bot start`

## Discord setup
Create the bot application and set `DISCORD_TOKEN`, `CLIENT_ID`, and `OWNER_IDS`. Invite with `bot` and `applications.commands` scopes.
- `ENABLE_GUILD_MEMBERS=true`: enable privileged Server Members Intent for welcome/goodbye/auto-role.
- `ENABLE_MESSAGE_XP=true`: non-privileged Guild Messages intent for XP.
- `ENABLE_MESSAGE_CONTENT=true`: enable privileged Message Content Intent for ticket transcripts.
- View Audit Log is needed for security actor attribution.
- Moderation requires corresponding bot permissions; ticket creation requires Manage Channels and permission overwrite access.

## Economy and games
NEX Coins are server-specific virtual currency without cash value, purchases or withdrawals. RPS and trivia are no-stakes casual games with no wagers or real rewards.

Never commit `.env` or disclose bot tokens. Use strong database credentials, private networking, encrypted backups and least-privilege bot permissions.
