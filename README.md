# Pogramy

Pogramy helps padel players find a missing player for a game, or a regular partner. Players set when they can play and at which clubs. Whoever is one player short picks a time slot and sees who is free then, and sends a game invitation in a couple of taps. Courts are booked where they always are; Pogramy only finds the player.

The name is Polish for "let's play". The interface is Polish-first, with a full English version.

> **Status:** in development, not released yet. The web app runs at [pogramy.app](https://pogramy.app) with test data only. **„Wypróbuj konto demo” („Try the demo account”)** signs you into a demo account straight away. Its data goes back to the start every midnight (Warsaw time).

## What works today

- **Availability:** weekly hours and date-specific hours, shared across the clubs a player plays at; availability can be paused until a date.
- **Finding a player:** players free for a chosen slot at your clubs, plus free friends and followed players from any club; filters by level, side and relationship. Or browse your clubs' players without a time filter, to find a regular partner.
- **Game invitations:** send, accept, decline, cancel with a message, reschedule. „Mam komplet” („Team complete”) cancels the other pending invitations for the same slot. Unanswered invitations expire when the slot starts.
- **After the game:** both players rate each other's level against what was declared, and the inviter confirms attendance. The ratings build a profile others can trust. A no-show can be disputed.
- **Start:** a timeline of the coming weeks, with arranged games, invitations waiting for an answer, and free time showing how many players are free then too.
- **Profiles and relationships:** level, side, playing since, activities, a short description; friends (with requests), followed players and followers; a personal invite link that ends in a friend request.
- **Messages:** one-to-one conversations that also show the game invitations between the two players.
- **Notifications:** in the app and by email, with per-type settings.
- **Safety:** blocking (the blocked player is never told), reports, and account deletion with anonymisation.
- **Admin panel:** clubs, reports, players (suspend, delete), and an append-only audit log.
- **Everywhere:** Polish and English, light and dark themes, phone, tablet and desktop layouts.

A React Native app (Expo) will reuse the same API, operations, validation, tokens and translations.

## Tech stack

| Part    | Technology                                                                                                    |
| ------- | ------------------------------------------------------------------------------------------------------------- |
| Web     | React 19 (React Compiler), Vite, TanStack Router and Query, Tailwind CSS v4, Base UI, React Hook Form, Lingui |
| API     | Node 24, Fastify 5, Apollo Server 5 (GraphQL), Prisma 7, PostgreSQL, Better Auth, pg-boss (background jobs)   |
| Shared  | One `schema.graphql` with GraphQL Code Generator, zod schemas, design tokens, PL/EN catalogs                  |
| Quality | TypeScript everywhere, ESLint, Prettier, Vitest, Testing Library, Testcontainers (real Postgres in tests)     |
| Hosting | API and database on Railway, web on Cloudflare Workers, email through Resend; CI on GitHub Actions            |

```
apps/
  web/              Vite single-page app
  api/              Fastify + Apollo Server, Prisma, background jobs
  mobile/           Expo (next)
packages/
  graphql-schema/   the API contract and codegen config
  graphql-client/   GraphQL operations and typed documents
  validation/       zod schemas for business rules, shared by web and API
  tokens/           design tokens and the Tailwind theme
  assets/           illustrations
  i18n/             Lingui config and the Polish and English catalogs
```

## How it is built

- **Decisions are written down.** Every product and technical decision is in a [decision log](docs/decisions.md) with its reasons and the options rejected.
- **One vocabulary.** A [glossary](docs/glossary.md) gives one name per concept in the UI, docs and code. [Use cases](docs/use-cases.md) have IDs (`GAME-04`) that code and tests refer to.
- **Security as requirements.** [Security and privacy requirements](docs/security.md) (`SR-…`) each name the test or check that verifies them, and accepted risks are listed with reasons.
- **The API is authoritative.** Business rules live in domain services and run in transactions where several rows change; the database adds constraints for rules that must never break (for example, a player never has two accepted invitations for overlapping slots).
- **Tested against a real database.** API integration tests start PostgreSQL in Docker; CI runs formatting, lint, type checks, tests and the build on every push.

## Running locally

Requirements: Node 24 (`.nvmrc`), Corepack, Docker.

```sh
corepack enable
yarn install
docker compose up -d                       # Postgres on port 5433
cp apps/api/.env.example apps/api/.env     # set BETTER_AUTH_SECRET: openssl rand -base64 32
cp apps/web/.env.example apps/web/.env
yarn workspace @pogramy/api prisma:migrate
yarn workspace @pogramy/api prisma:seed    # real clubs and development players
yarn workspace @pogramy/api dev            # http://localhost:4000
yarn workspace @pogramy/web dev            # http://localhost:5173
```

Development players sign in with `ola@example.com` (and others in `apps/api/prisma/seed.ts`) and the password `pogramy-dev-password`; emails are printed to the API console. For the demo account, set `DEMO_PASSWORD` in `apps/api/.env` and run `yarn workspace @pogramy/api demo:reset`.

Checks: `yarn format:check`, `yarn lint`, `yarn typecheck`, `yarn test` (needs Docker), `yarn build`.

## Documentation

The [documentation index](docs/README.md) covers product scope, decisions, glossary, use cases, state diagrams, the domain model, the tech stack and security.
