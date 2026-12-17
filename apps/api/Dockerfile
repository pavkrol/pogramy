# Build context: the repository root (a Yarn workspaces monorepo).
FROM node:24-slim

# Prisma's migration engine needs OpenSSL.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN corepack enable

# Every workspace manifest, so the install matches yarn.lock; only the API's dependencies are installed.
COPY package.json yarn.lock .yarnrc.yml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/mobile/package.json apps/mobile/
COPY packages/graphql-schema/package.json packages/graphql-schema/
COPY packages/graphql-client/package.json packages/graphql-client/
COPY packages/tokens/package.json packages/tokens/
COPY packages/validation/package.json packages/validation/
COPY packages/i18n/package.json packages/i18n/
COPY apps/api/prisma apps/api/prisma
COPY apps/api/prisma.config.ts apps/api/
RUN yarn workspaces focus @pogramy/api

COPY packages/graphql-schema packages/graphql-schema
COPY packages/validation packages/validation
# D-106, D-108: the demo players' illustrations.
COPY packages/assets/images packages/assets/images
COPY apps/api apps/api
# Readable, not writable, by the runtime user.
RUN chmod -R a+rX /app

ENV NODE_ENV=production
WORKDIR /app/apps/api
USER node
CMD ["/app/node_modules/.bin/tsx", "src/server.ts"]
