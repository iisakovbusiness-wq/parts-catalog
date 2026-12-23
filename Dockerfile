# Bun installs the packages and runs the scripts, Node.js runs Next.js.
FROM node:24.24.0-slim AS source
COPY --from=oven/bun:1.5.0-slim /usr/local/bin/bun /usr/local/bin/bun
RUN mkdir /app && chown node:node /app
WORKDIR /app
USER node
ENV NEXT_TELEMETRY_DISABLED=1
COPY --chown=node:node package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY --chown=node:node . .

FROM source AS build
# The build loads every module once, and Better Auth insists on these two. The app reads its own
# values when it starts, nothing from here ends up in it.
RUN BETTER_AUTH_URL=http://localhost BETTER_AUTH_SECRET=only-while-building-not-used-by-the-app \
  bun run build

FROM node:24.24.0-slim AS server
WORKDIR /app
USER node
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
EXPOSE 3000
HEALTHCHECK --interval=5s --timeout=4s --retries=12 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]

FROM mcr.microsoft.com/playwright:v1.66.1-noble AS e2e
WORKDIR /app
RUN chown pwuser:pwuser /app
USER pwuser
COPY --from=source --chown=pwuser:pwuser /app ./
CMD ["node_modules/.bin/playwright", "test"]
