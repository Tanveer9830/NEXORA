# NEXORA deployment

## Ubuntu and Docker Compose
Install Docker Engine and Compose, clone the repository, copy `.env.example` to `.env`, configure credentials and a strong database password, then run `docker compose up -d --build`. Inspect logs with `docker compose logs -f bot`.

PostgreSQL and Redis stay on a private Compose network. Back up PostgreSQL off-host and test restores.

## Pterodactyl
Use a Node.js 22 egg with persistent storage. Put values from `.env.example` into panel environment settings. PostgreSQL/Redis must be privately reachable.
Install: `corepack enable && pnpm install --no-frozen-lockfile`
Startup: `pnpm prisma:generate && pnpm --recursive --if-present build && pnpm db:migrate && pnpm --filter @nexora/bot start`

## Optional AI setup
AI is disabled globally and per server by default. To use it, set `AI_ENABLED=true` and configure `AI_BASE_URL`, `AI_MODEL`, and `AI_API_KEY` (only if required) for an OpenAI-compatible `/chat/completions` endpoint. The default URL points to a local Ollama-compatible API. A guild owner or authorized NEXORA admin with `settings.manage` can enable it and set a per-user daily limit using `/ai settings`. `/ai clear` deletes the user's saved conversation for the current server. One-off `/ask` and `/ai summarize` prompts are not stored as history.

## Discord setup
Create a bot application, configure `DISCORD_TOKEN`, `CLIENT_ID`, `OWNER_IDS`, and invite with `bot` + `applications.commands` scopes.
- `ENABLE_GUILD_MEMBERS=true`: privileged Server Members Intent for join/leave messages and auto-role.
- `ENABLE_MESSAGE_XP=true`: Guild Messages intent for XP.
- `ENABLE_MESSAGE_CONTENT=true`: privileged Message Content Intent for transcripts.
- View Audit Log is needed for actor attribution.
- Moderation needs corresponding bot permissions; ticket creation needs Manage Channels and channel overwrite rights.

Never commit `.env` or share bot tokens. Use strong DB credentials, private networking, encrypted backups, and least-privilege bot permissions.
