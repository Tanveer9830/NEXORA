FROM node:22-alpine
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --no-frozen-lockfile
RUN pnpm build
ENV NODE_ENV=production
CMD ["pnpm","--filter","@nexora/bot","start"]
