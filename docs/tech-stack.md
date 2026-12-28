# Pogramy — tech stack

Last updated: 2026-12-28. Reasons for the key choices: `decisions.md` (D-008–D-011, D-016, D-033, D-042, D-043, D-045).

TypeScript across the project: mobile app (Expo), web (Vite SPA), API (Fastify + GraphQL), tied together by a single GraphQL schema and shared packages in a monorepo.

## Architecture and monorepo

- **Yarn 4 workspaces**, `nodeLinker: node-modules` (Metro in React Native does not work with Plug'n'Play).
- **Contract:** a single `schema.graphql` → GraphQL Code Generator.
- Tasks run with `yarn workspaces foreach` (no Turborepo); TypeScript `~6.0` (D-042).
- Local database: Postgres in `compose.yaml` (host port 5433).
- A pre-commit hook (simple-git-hooks + lint-staged) + CI keep formatting, lint and the generated types in sync; a commit-msg hook (`scripts/check-commit-msg.js`) allows one-line messages only.
- `scripts/check-names.js` (CI) checks what ESLint cannot: kebab-case file names and no barrel files in `apps/web/src`, no inflected „Pogramy” in the catalogs. `yarn verify` (`scripts/verify.sh`) runs the whole CI check locally without the `.env` files.
- Claude Code project settings (`.claude/settings.json`): permissions for the routine checks, `git push` denied, and hooks that block edits of generated files and run Prettier after each edit (D-110); project skills in `.claude/skills/` for the repeated procedures: `handover`, `prisma-migration`, `feature-slice`, `review-changes` (D-111); the `security-reviewer` subagent in `.claude/agents/` checks changes against `security.md` (D-115).
- Automated reviews (D-115): `.github/workflows/main-review.yml` (daily, only when `main` has new commits), `dependency-review.yml` (weekly) and `dependency-fix.yml` (when CI fails on the dependency pull request), with their instructions in `.github/prompts/`.
  - `anthropics/claude-code-action` runs Claude Code on a GitHub runner, where Docker is available for the integration tests, so there is no agent runner to build or host.
  - The Claude GitHub App gives the action a short-lived token for this repository, so no personal access token is needed for branches, pull requests and issues.
  - GitHub secrets: `CLAUDE_CODE_OAUTH_TOKEN` (Claude subscription) and `ADVISORY_TOKEN` (fine-grained, this repository, security advisories only).

```
apps/
  web/              Vite SPA
  mobile/           Expo
  api/              Fastify + Apollo Server
packages/
  graphql-schema/   schema.graphql + codegen config (resolver types are generated into apps/api)
  graphql-client/   .graphql operations + typed documents (web and mobile)
  validation/       zod schemas: business rules, env, external data
  tokens/           design tokens (Tailwind v4 theme for web and mobile)
  assets/           images shared by web and mobile (empty states, success screens)
  i18n/             Lingui config, PL/EN catalogs (.po) and language detection for web and mobile (D-104)
```

**Shared:** contract and types, GraphQL operations, validation rules, tokens, images, translations, domain logic.
**Separate:** UI components, navigation, screens.

## Web (`apps/web`)

| Area         | Technology                                                                                                                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Build        | Vite 8 (Rolldown)                                                                                                                                                                                                                                                                                                                    |
| UI runtime   | React 19 + React Compiler (Babel preset through `@rolldown/plugin-babel`, D-056); `@babel/core` stays on 7 — `babel-plugin-react-compiler` 1.0 is built on `@babel/types` 7 and under Babel 8 silently skips components with default prop values                                                                                     |
| Routing      | TanStack Router (file-based)                                                                                                                                                                                                                                                                                                         |
| Data         | TanStack Query + typed documents from codegen (`client-preset`, plain strings) sent with a small `fetch` wrapper                                                                                                                                                                                                                     |
| Components   | shadcn/ui (Base UI); `class-variance-authority` for component variants and `tw-animate-css` for open/close animations, both required by shadcn/ui                                                                                                                                                                                    |
| Translations | Lingui (`@lingui/core`, `@lingui/react`, `@lingui/vite-plugin`; `@lingui/cli` and `@lingui/conf` in `packages/i18n`) — Polish text stays in the code as the source and is collected into `.po` catalogs, with Polish plurals and the same tool for React Native and API emails; the Vite plugin compiles catalogs and macros (D-104) |
| Photo crop   | `react-easy-crop` — drag, pinch and wheel zoom under a round frame for the profile photo (D-108); Base UI has no cropper                                                                                                                                                                                                             |
| Calendar     | `react-day-picker` — accessible keyboard date grid in the active language, styled in `shared/ui/calendar.tsx`; Base UI has no date picker                                                                                                                                                                                            |
| Styling      | Tailwind CSS v4; theme generated from `packages/tokens/tokens.json` (design system), light theme by default, dark theme switched in the app (D-059); Hanken Grotesk self-hosted (`@fontsource`)                                                                                                                                      |
| Long lists   | `@tanstack/react-virtual` — renders only the visible messages of a conversation and keeps the position when older ones load above (D-081)                                                                                                                                                                                            |
| Forms        | React Hook Form + `@hookform/resolvers` (zod), schemas from `packages/validation`                                                                                                                                                                                                                                                    |
| Hosting      | Cloudflare (static SPA)                                                                                                                                                                                                                                                                                                              |

Session: a cookie set by `api.<domain>` for the parent domain (same-site, also works on iOS).

## Mobile (`apps/mobile`)

| Area       | Technology                                                             |
| ---------- | ---------------------------------------------------------------------- |
| Framework  | React Native + Expo (current SDK)                                      |
| Routing    | Expo Router                                                            |
| Data       | TanStack Query (refetch via `AppState`) + typed documents from codegen |
| Components | React Native Reusables (shadcn/ui port)                                |
| Styling    | Uniwind (Tailwind v4)                                                  |
| Forms      | React Hook Form (`Controller`) + zod                                   |
| Push       | `expo-notifications` + Expo Push Service (APNs / FCM)                  |
| Platforms  | iOS, Android                                                           |

## API (`apps/api`)

| Area            | Technology                                                                                                                                                                                                                                     |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HTTP server     | Fastify 5 (ESM)                                                                                                                                                                                                                                |
| CORS            | `@fastify/cors` — the web app on its own domain calls the API with the session cookie (credentials)                                                                                                                                            |
| GraphQL         | Apollo Server 5 + Fastify integration                                                                                                                                                                                                          |
| Batching        | `dataloader` — per-request loaders for `Player` fields (clubs, relationship, following), so a list of players costs one query per field instead of one per player                                                                              |
| ORM / DB        | Prisma 7 (Rust-free client, driver adapters, `prisma.config.ts`) on PostgreSQL                                                                                                                                                                 |
| Validation      | zod: env, external data (OAuth, push subscriptions), business rules                                                                                                                                                                            |
| Background jobs | pg-boss (Postgres-backed queue: delayed jobs, cron, retries, deduplication), in the API process, own `pgboss` schema, at most 2 connections (D-080); `@opentelemetry/api` only because pg-boss 12 requires it as a peer — no-op without an SDK |
| Files           | Cloudflare R2 through `aws4fetch` (a small S3 request signer, for uploads and signed links); `@fastify/multipart` for the photo upload route; `sharp` (libvips) decodes, crops and re-encodes photos to WebP (D-108)                           |
| Content check   | `@anthropic-ai/sdk`, the official client for the Anthropic API, whose structured output with a zod schema keeps the model's answer to a fixed shape; Claude Haiku 5.5 checks new profile descriptions and photos in jobs every minute (D-105)  |
| Email           | Resend                                                                                                                                                                                                                                         |
| Logging         | pino (built into Fastify)                                                                                                                                                                                                                      |
| Runtime         | long-running Docker container; TypeScript run with tsx, no build step (D-043)                                                                                                                                                                  |
| Configuration   | `dotenv` loads `apps/api/.env` locally; production reads real environment variables                                                                                                                                                            |

## Sign-in (MVP)

- email + password
- magic link
- Google (not built yet; the web first, D-119)
- Apple (required by App Store Guideline 4.8 alongside Google sign-in; with the mobile app, D-119)

Implementation: Better Auth (core + `magicLink` and `expo` plugins), mounted in the API at `/api/auth/*`, outside the GraphQL contract (D-045). Web: `HttpOnly` cookie; mobile: session in `expo-secure-store` through the Expo plugin. Links carrying a token are `https://` universal links / App Links. Hardening requirements: `security.md` (SR-AUTH).

## Pogramy invite links (D-014, D-103)

- One permanent link per player, e.g. `pogramy.app/i/<token>`; a new one replaces it.
- App installed → universal link (iOS) / App Link (Android) opens the app.
- App not installed → a web page with the invitation and store buttons. After installation the token has to be passed to the app (deferred deep linking) — method to be chosen, see "Open".

## Demo account (D-106)

- `DEMO_PASSWORD` (at least 32 characters, `openssl rand -base64 32`) turns it on; it is the demo account's password and lives only in the API's environment.
- On the web, `VITE_DEMO_ENABLED=true` shows the development banner and „Wypróbuj konto demo”; the `deploy-web` job sets it.
- `POST /api/demo/session` signs in through Better Auth's email sign-in, so the session is an ordinary one.
- The pg-boss job `reset-demo-world` runs at midnight (Warsaw) and at start-up when the demo account is missing; `yarn workspace @pogramy/api demo:reset` runs it by hand. The data is in `apps/api/src/demo/world.ts` and needs the clubs Interpadel, Loba Padel and Toro Padel.

## Real-time data

**MVP without WebSockets.** New message → push → the app invalidates the query. On an open conversation, polling every ~5 s (D-074). Refetch when returning to the app.

**After MVP:** GraphQL subscriptions (`graphql-ws`) + `LISTEN/NOTIFY` in Postgres.

## Notifications (MVP)

| Event                                                                              | Channel                                  | When                                                                                                                                                                       |
| ---------------------------------------------------------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Game invitation received                                                           | push                                     | immediately                                                                                                                                                                |
| Game invitation accepted or declined                                               | push (+ email on acceptance)             | immediately                                                                                                                                                                |
| Game invitation cancelled                                                          | push                                     | immediately                                                                                                                                                                |
| Game invitation rescheduled (D-035)                                                | push ("Time changed")                    | immediately                                                                                                                                                                |
| New message in a conversation (preview ~100 chars, D-047)                          | push (grouped)                           | immediately, at most one per few minutes                                                                                                                                   |
| Arranged game reminder                                                             | push (both parties)                      | 2 h before the slot starts                                                                                                                                                 |
| Post-game rating (both parties, D-031)                                             | push                                     | right after the slot ends, at any time of day (D-033); one reminder, then it expires                                                                                       |
| Marked as absent (with the "That's a mistake" action, D-032)                       | push                                     | immediately after the rating                                                                                                                                               |
| Game invitation expired                                                            | none (background job)                    | slot start passed without a response                                                                                                                                       |
| Friend request received                                                            | push                                     | immediately                                                                                                                                                                |
| Friend request accepted                                                            | push                                     | immediately                                                                                                                                                                |
| Description or photo rejected, description approved after a review request (D-105) | in the app + email, cannot be turned off | right after the model's or the admin's decision                                                                                                                            |
| Forgotten partner reminder (D-051)                                                 | push                                     | every 7 days after a pair's last game, if both have overlapping windows in the next 7 days; a daily pg-boss job picks pairs whose last game ended a multiple of 7 days ago |
| Magic link, email verification                                                     | email                                    | immediately                                                                                                                                                                |

Accepting a game invitation takes the slot out of the invitee's availability (D-016) and declines their other pending invitations for an overlapping slot (D-027) — in the same transaction. An exclusion constraint on `invitations` guarantees that two invitations for overlapping slots cannot both be accepted, even by concurrent requests (the violation maps to `SLOT_TAKEN`).

Rules:

- **Outbox (D-044):** resolvers write notifications to an outbox table in the same transaction; a background worker delivers them.
- **Until the mobile app exists (D-096):** every event is listed in „Powiadomienia” in the app; emails go out for a received and an accepted invitation, a cancelled game, the 2 h reminder, a new message still unread after 10 minutes, and a resolved report. The channels in the table above describe the state with push.
- **Email as fallback:** no active push token or a delivery error from Expo. Web users get email.
- **Push tokens:** a separate job checks delivery receipts from Expo and removes inactive tokens.
- **Deduplication:** key = event + recipient.
- **Settings (D-052):** each notification type (`NotificationType`) can be turned off in the profile; the worker skips types the recipient turned off, on every channel. Sign-in emails, rating requests and "marked as absent" (D-053) are always sent.
- **Retention:** a daily job deletes expired and no longer needed data (D-048).
- **Time:** UTC in the database, Europe/Warsaw in the UI.

## Quality

| Area                  | Technology                                                                                                                                                                                                                                                                                                            |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit tests            | Vitest                                                                                                                                                                                                                                                                                                                |
| Component tests       | Testing Library on `jsdom` (web), React Native Testing Library (mobile)                                                                                                                                                                                                                                               |
| API mocks             | MSW                                                                                                                                                                                                                                                                                                                   |
| API integration tests | Vitest + real Postgres (Testcontainers)                                                                                                                                                                                                                                                                               |
| Web E2E               | Playwright                                                                                                                                                                                                                                                                                                            |
| CI                    | GitHub Actions: lint, typecheck, tests, codegen check, migrations check (apply to an empty Postgres, diff against `schema.prisma`); agent reviews of `main` (daily) and of the dependencies (weekly, with `yarn npm audit`) (D-115)                                                                                   |
| Formatting / lint     | Prettier; ESLint with typescript-eslint (type-checked), simple-import-sort, prefer-arrow-functions, @vitest/eslint-plugin; web: eslint-plugin-boundaries (routes → modules → shared, no imports between modules); web: @eslint-react, react-hooks, react-refresh, jsx-a11y, TanStack Query and Router plugins (D-056) |

## Infrastructure and costs

| Item                  | Service                                          | Cost                                                                                      |
| --------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| API + background jobs | Railway (EU region), spending limit set          | Hobby USD 5/month with USD 5 usage included, realistically ~USD 10–15                     |
| PostgreSQL            | Railway (same private network)                   | within usage                                                                              |
| Database backups      | own encrypted `pg_dump` to Cloudflare R2 (D-057) | 0 within the R2 free tier                                                                 |
| Profile photos        | Cloudflare R2, private bucket (D-108)            | 0 within the R2 free tier (10 GB)                                                         |
| Content check         | Anthropic API, Claude Haiku 5.5 (D-105)          | well under USD 1 a month (about USD 0.0001 a photo); a monthly spend limit in the Console |
| Web                   | Cloudflare (static)                              | 0                                                                                         |
| Email                 | Resend                                           | 0 up to 3,000/month and 100/day                                                           |
| Push                  | Expo Push Service                                | 0                                                                                         |
| App Store             | Apple Developer Program                          | USD 99/year                                                                               |
| Google Play           | developer account                                | USD 25 one-off                                                                            |

The API runs in a Docker container, so moving to a VPS (e.g. Hetzner + Dokploy) stays easy.

### Deployment

**API on Railway** — one service built from the repository root with `apps/api/Dockerfile`:

- Config as code: `apps/api/railway.json` (Dockerfile build, `prisma migrate deploy` as the pre-deploy command, health check on `/health`). In the service settings the Railway config file path is `/apps/api/railway.json` (it does not follow a root directory setting).
- Watch paths, so web-only changes do not redeploy the API: `/apps/api/**`, `/packages/graphql-schema/**`, `/packages/validation/**`, `/packages/assets/**`, `/package.json`, `/yarn.lock`, `/.yarnrc.yml`, `/.dockerignore`.
- Region EU; deploy from `main` only after CI passes; custom domain `api.pogramy.app` (CNAME in Cloudflare, DNS only).
- Variables: `DATABASE_URL` (reference to the Postgres service, private network), `NODE_ENV=production`, `TRUST_PROXY_HOPS=2` (Railway routes traffic through a CDN edge and an internal proxy and strips client-sent `X-Forwarded-For`; checked on 2026-09-27; the logged `clientIp` must stay the real client, not `152.233.…` or `100.64.…`), `API_URL=https://api.pogramy.app`, `WEB_URL=https://pogramy.app`, `COOKIE_DOMAIN=pogramy.app`, `BETTER_AUTH_SECRET` (new, `openssl rand -base64 32`), `RESEND_API_KEY`, `EMAIL_FROM=Pogramy <no-reply@mail.pogramy.app>`, `EMAIL_REPLY_TO=kontakt@pogramy.app`, `DEMO_PASSWORD` (D-106), `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_JURISDICTION=eu` (D-108; the bucket is in the EU jurisdiction; a token with object read and write on that bucket only), `ANTHROPIC_API_KEY` (D-105; `pogramy-production`, without an expiry date: an expired key would quietly send every description to the admin). `PORT` is set by Railway.
- The image runs as the unprivileged `node` user with read-only application files; the API refuses to start with missing or invalid variables.

**Web on Cloudflare Workers** (static assets, no Worker script) — `apps/web/wrangler.jsonc`:

- Deployed by the `deploy-web` job in `.github/workflows/ci.yml` on pushes to `main` after CI passes (D-061): `yarn workspace @pogramy/web build` with `VITE_API_URL=https://api.pogramy.app` and `VITE_DEMO_ENABLED=true` (D-106), then `yarn workspace @pogramy/web deploy` with the commit subject as the version message and the short SHA as its tag. GitHub secrets: `CLOUDFLARE_API_TOKEN` (Workers edit only) and `CLOUDFLARE_ACCOUNT_ID`. Automatic Workers Builds are off.
- Custom domain `pogramy.app`; `www.pogramy.app` redirects to it.
- Security headers (CSP, HSTS, `X-Frame-Options`, …) come from `apps/web/public/_headers`; `connect-src` in the CSP must match the API URL.

### Accounts to set up

Domain: `pogramy.app` (Cloudflare Registrar and DNS). These need no code but take time to verify, so they start before the first deployment, which follows the web sign-in screens.

- [x] **Resend:** account; sending domain `mail.pogramy.app` verified (DNS records added in Cloudflare).
- [x] **Resend:** API key (sending access only) in the Railway environment variables.
- [x] **First deployment** (2026-09-27): API on `api.pogramy.app` (Railway), web on `pogramy.app` (Cloudflare Workers), `www` redirects to it; sign-up, email verification and magic link work in production.
- [x] **Client IP behind Railway** (2026-09-27): the chain is "client, CDN edge" with client-sent headers stripped; `TRUST_PROXY_HOPS=2`; request logs keep a truncated `clientIp` to watch it.
- [x] **After the first deployment** (2026-09-28): an error screen when the API is unreachable; Railway watch paths, so web-only changes do not redeploy the API; the web deploys from CI after it passes (D-061).
- [ ] **Before the public launch:** consider proxying `api.pogramy.app` through Cloudflare (DDoS protection, WAF); needs a new `TRUST_PROXY_HOPS` value and a rate-limit check.
- The general mutation limit (D-107) keeps its counters in the API process: running a second API instance needs them moved to Postgres first.
- [x] **Cloudflare Email Routing:** `kontakt@pogramy.app` forwarded to the owner's mailbox (contact address for replies, `SECURITY.md` and the privacy policy).
- [ ] **Railway DPA:** Railway's data processing agreement is not part of its terms; it is signed through the DocuSign form linked from railway.com/legal/dpa. The privacy policy relies on its standard contractual clauses (D-112). Resend's DPA is part of its terms and adds the EU-US Data Privacy Framework.
- [ ] **Privacy policy on a plan change:** the policy states that Railway keeps logs for 7 days (Hobby; Pro keeps 30). A plan change updates `/privacy` and its date (D-112).
- [ ] **Replies from `kontakt@pogramy.app`:** before the public launch, set up Gmail "Send mail as" through Resend SMTP (verify `pogramy.app` in Resend, a separate API key for Gmail), so replies to players do not reveal the owner's private address.
- [x] **DMARC** on `pogramy.app` with `p=none`; reports collected by Cloudflare DMARC Management.
- [x] **Deliverability** (2026-09-27): the verification email lands in the Gmail inbox; SPF, DKIM and DMARC all pass.
- [ ] **DMARC:** 2–4 weeks after the app starts sending email, review the reports; if legitimate mail (Resend, forwarding) passes, move to `p=quarantine`, then `p=reject`.
- [ ] **Apple Developer Program** (Individual, USD 99/year):
  - enrolment; trader status for the EU (Digital Services Act) declared in App Store Connect,
  - Sign in with Apple: App ID, Services ID for the web, a key for the client secret JWT and for token revocation (SR-AUTH-14),
  - `pogramy.app` registered as an email source for Apple's private relay, so email reaches players with a hidden Apple address.
- [ ] **Google:**
  - Google Play Console (personal account, USD 25 one-off); new personal accounts must run a closed test with a group of testers before publishing to production — plan it ahead,
  - Google Cloud: OAuth consent screen and OAuth client IDs for web, iOS and Android (Google sign-in).

## After MVP

- Game clips: S3-compatible storage with uploads via presigned URLs, length and size limits.
- GraphQL subscriptions (see above).
- Observability: Sentry.
- Notification delivery worker rewritten in Go as a separate service, reading the outbox table (D-044).

## Open

- Mobile builds: locally on a Mac or EAS Build.
- Mobile E2E (e.g. Maestro) — whether in MVP.
- Icons: Lucide (adopted in the design system; default in shadcn/ui and RN Reusables).
- Passing the invite token after installation: a short code entered at sign-up (simplest), Play Install Referrer on Android, an external deferred deep linking service.

## Rejected

| Option                                  | Why not                                                                                              |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Next.js                                 | App behind sign-in, SSR brings nothing but needs a Node server; weaker PWA/Apollo support            |
| PWA                                     | Push on iOS only after adding to the home screen, no background sync; native apps chosen             |
| Flutter                                 | New language (Dart), no sharing of TS/codegen/zod with the monorepo, longer path from mockup to code |
| Expo as the only UI (web too)           | The web app should showcase a typical web stack and evolve independently                             |
| AWS + Terraform (ECS, Lambda, RDS, NAT) | High fixed costs without traffic; Lambda fits background jobs and Prisma poorly                      |
| Apollo Client                           | Duplicates TanStack Query                                                                            |
| Mantine                                 | shadcn/ui gives one UI model with RN Reusables on mobile and fits RHF better                         |
| TanStack Form                           | Preference for and experience with React Hook Form                                                   |
| WebSockets in MVP                       | Rare, short messages; the connection drops in the background anyway; push is needed anyway           |
| BullMQ                                  | Requires Redis                                                                                       |
| Render                                  | Free instance sleeps (conflicts with pg-boss)                                                        |
| Neon                                    | pg-boss keeps the database awake; the free tier runs out mid-month                                   |
| Hetzner + Dokploy                       | A good alternative for later; more maintenance work to start with                                    |
