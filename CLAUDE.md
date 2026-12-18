# Pogramy

Mobile-first app that helps padel players find a missing player for a game, or a regular partner. It works alongside Playtomic: courts are booked where they always are; Pogramy only finds the player. Built by one developer, 10–20 hours a week.

## Documentation — read before changing behaviour

| File                     | Use it for                                                          |
| ------------------------ | ------------------------------------------------------------------- |
| `docs/product-scope.md`  | What v1 does and what is deliberately out of scope                  |
| `docs/decisions.md`      | Decision log (D-001…). Reasons and rejected options                 |
| `docs/glossary.md`       | One name per concept in UI, docs and code                           |
| `docs/use-cases.md`      | Use cases with IDs (e.g. `GAME-04`) used in issues, business rules  |
| `docs/state-diagrams.md` | Lifecycle of `Invitation` and `AttendanceCheck`                     |
| `docs/domain-model.md`   | Entities, relationships, derived values                             |
| `docs/tech-stack.md`     | Stack, monorepo layout, notifications, infrastructure               |
| `docs/security.md`       | Security and privacy requirements (`SR-…`) and how each is verified |

The physical model is `apps/api/prisma/schema.prisma`; the API contract is `packages/graphql-schema/schema.graphql`.

## Working rules

- Stay within v1. If a change touches anything under "Deliberately out of scope for v1" in `docs/product-scope.md`, say so explicitly and do not add it quietly.
- Prefer the simplest solution to build and maintain alone. Every new service or dependency needs a one-sentence justification.
- Say so when an idea is weak or contradicts an earlier decision.
- Record new product or technical decisions in `docs/decisions.md` (date, decision, reason, rejected options, status). Newest entry on top.
- When behaviour changes, update the affected docs in the same change (use cases, state diagrams, domain model, glossary).
- A new or changed feature updates the demo world (`apps/api/src/demo/world.ts`) in the same change, so the demo account shows it (D-106).
- Never model designs, screens, UI copy or features on other apps with similar functionality. Do not open, reference or adapt their screens. If a proposal resembles an existing competing app, say so and suggest a different approach.

## Guardrails for AI-written changes

- Before writing code, read this file and the CLAUDE.md of every workspace the change touches. Existing code is not proof that a pattern is allowed: if it breaks a rule here, do not copy it — report it.
- No exception to any rule in these files without asking first. Not for "a small thing", not because neighbouring code does it.
- A change that touches more than three files, adds a pattern, a dependency or a screen: first write a short plan (files, approach, any rule it bends) and wait for approval.
- UI: no control that does not work (e.g. a drag handle without swipe), no pre-filled values the player should choose, no explanatory copy or notes the design did not ask for.
- A screen with a mockup is built as drawn. Before handover, screenshot it at phone, tablet and desktop next to the mockup boards and end the handover with `Differences from the mockup:` and a list, or `none`.
- New dependency: its one-sentence justification goes into `docs/tech-stack.md` in the same change.
- Before handing over, run what CI runs, without local `.env` files: `yarn install --immutable`, `yarn codegen` (generated files must not change), `yarn format:check`, `yarn lint`, `yarn typecheck`, `yarn test`, `yarn build` (`packages/tokens/theme.css` must not change). After a `schema.prisma` change also CI's migrations check: `yarn workspace @pogramy/api prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code`.
- The handover message ends with `Deviations from CLAUDE.md:` and a list, or `none`. Never omit it.
- Never `git push`; commit messages are one line, no body, no trailers.

## Language

- Everything in the repository is in English: code, identifiers, comments, docs, commit messages.
- The UI is Polish-first with an English version. UI copy quoted in docs is Polish with an English gloss.
- Never inflect the name „Pogramy” in Polish. It is a verb ("let's play"), not a plural noun: no „w Pogramach”, „z Pogramami”, „do Pogramów”. Rephrase instead („Jeśli masz konto…”, „Nie możemy połączyć się z serwerem”).

## Conventions

- TypeScript everywhere; Yarn 4 workspaces (`nodeLinker: node-modules`).
- Prisma 7: `prisma-client` generator with an explicit `output`; the database URL lives in `apps/api/prisma.config.ts`; PostgreSQL through `@prisma/adapter-pg`.
- Database tables and columns in `snake_case` (`@@map` / `@map`); models and fields in camelCase/PascalCase.
- Enum values in `UPPER_SNAKE_CASE`, identical in Prisma and GraphQL. Docs write them in camelCase (`pending` → `PENDING`).
- Timestamps in UTC (`timestamptz`); availability windows as local wall-clock time (Europe/Warsaw), minutes from midnight.
- Players are never hard-deleted — deletion anonymises the account (D-019).
- Business-rule errors are GraphQL errors with `extensions.code` from the `ErrorCode` enum.
- Game invitation state changes that touch several rows (accept, reschedule, team complete, block, account closure) run in one transaction.

## Before you finish a change

- Run `yarn typecheck` and `yarn lint` (or `yarn workspace @pogramy/<name> typecheck` for one workspace). Fix what they report; never leave the repo in a broken compile state.
- Changed `packages/graphql-schema/schema.graphql` or any `.graphql` operation → run codegen and commit the generated files.
- Changed `apps/api/prisma/schema.prisma` → create a migration and run `prisma:generate` (Prisma 7 no longer generates on `migrate dev`).

## Generated files — never edit by hand

- `apps/api/src/graphql/generated/`, `packages/graphql-client/src/generated/` → `yarn codegen`
- `apps/api/src/generated/prisma/` → `yarn workspace @pogramy/api prisma:generate`
- `apps/web/src/routeTree.gen.ts` → the TanStack Router Vite plugin (`dev` / `build`)
- `packages/tokens/theme.css` → `yarn workspace @pogramy/tokens build` from `tokens.json`
- Applied migrations in `apps/api/prisma/migrations/` → add a new migration instead

A Claude Code hook (`.claude/hooks/protect-generated.js`) blocks edits of these files; another runs Prettier on every edited file.

## Change discipline

- Minimal diffs: only what the task needs. No drive-by refactors, no unrelated formatting, no renames "while you're there".
- Match the codebase: naming, file layout, import style. Look at neighbouring files before adding a new pattern.
- Do not create new Markdown files unless asked. Updating existing docs affected by a behaviour change is required (see Working rules).
- Use glossary names (`docs/glossary.md`) for domain concepts, in full words (`invitation`, not `inv`). Common abbreviations (`id`, `props`, `ref`) are fine.

## TypeScript

- `import type` for type-only imports (`verbatimModuleSyntax` enforces it).
- Functions as arrow functions (`const parseEnv = () => …`), never `function` declarations; enforced by `prefer-arrow-functions`. Imports are sorted by `simple-import-sort` (autofix).
- Every `if` / `else` body is a braced block, even a single `return` (`curly: all`); no one-line `if (x) return …`.
- No `any`: use `unknown` and narrow. Prefer type guards to casts.
- Prefer string-literal unions and generated enums to bare `string`.
- Names say plainly what a value holds or what a function does:
  - a boolean reads as a yes/no question and starts with `is`, `has`, `can` or `should`: `isOpen`, `isAvailable`, `hasError`, `canInvite` — not `open`, `available`, `error`;
  - a function or handler starts with a verb naming its action: `openDialog`, `closeDialog`, `saveDraft`, `removeClub` — not `dialog`, `draft`, `club`;
  - props required by a library keep the library's names (`open`, `onOpenChange`); the values passed to them follow the rule (`open={isInviteOpen}`).
  - Existing names that break the rule are renamed in a dedicated change, not as a drive-by.
- `noUncheckedIndexedAccess` is on: handle `undefined` from index access instead of asserting it away.
- Well-written code explains itself. No comments on obvious things; comment only when it adds real value the code cannot carry (a non-obvious reason, a requirement ID such as `SR-AUTH-06`). At most one line per comment — ask before writing a longer one. No JSDoc blocks.

## Security

- Requirements live in `docs/security.md`. A change that touches authentication, authorization, personal data or the API surface updates it in the same change (new `SR-` entry or a status change).
- Never log tokens, secrets or personal data (emails, names, message bodies).
- Client-side validation is for UX; the API is authoritative. Shared zod schemas live in `packages/validation`.
- New environment variable → add it to the env schema and to `.env.example`.
- External links opened in a new tab: `rel="noopener noreferrer"`.

## Code review

When asked to review:

1. A short summary.
2. Proposed fixes as a numbered list, each with a before/after snippet.
3. Ask which numbers to apply (e.g. `1,3,7`); apply only those.

## Tests

- Vitest everywhere; Testing Library on the web, Testcontainers (real Postgres) for API integration tests. MSW (API mocks) and Playwright (web E2E) are planned, not installed yet.
- Colocate unit tests as `name.test.ts(x)` next to the source.
- Query by role first (`getByRole`), then text; `getByTestId` only when neither works. Assert what the user sees, not implementation details.

## Commands

Node 24 (`.nvmrc`), Yarn 4 via Corepack (`corepack enable`).

- `yarn install` — install dependencies and the git hooks: pre-commit (lint-staged), commit-msg (one line only), pre-push (`yarn typecheck && yarn test`, needs Docker for the API integration tests)
- `yarn format` / `yarn format:check` — Prettier
- `yarn lint` / `yarn lint:fix` — ESLint (one flat config at the root)
- `yarn typecheck` — `tsc` in every workspace that has a `typecheck` script
- `yarn build` — builds every workspace with a `build` script (theme from tokens, then the web app)
- `yarn workspace @pogramy/web dev` — web app on http://localhost:5173 (needs the API; copy `apps/web/.env.example` to `apps/web/.env`)
- `yarn workspace @pogramy/tokens build` — regenerate `packages/tokens/theme.css` after changing `tokens.json`
- `yarn test` — Vitest in every workspace that has a `test` script; API integration tests (`*.integration.test.ts`) start Postgres with Testcontainers, so Docker must be running
- `yarn workspace @pogramy/api vitest run src/time.test.ts` — one test file (same for `web` and `i18n`)
- `yarn codegen` — GraphQL Code Generator (config in `packages/graphql-schema/codegen.ts`)
- `yarn workspace @pogramy/i18n extract` — collect UI texts into `packages/i18n/locales/*.po` (D-104)
- `docker compose up -d` — local Postgres on port 5433; then copy `apps/api/.env.example` to `apps/api/.env`, set `BETTER_AUTH_SECRET` (`openssl rand -base64 32`) and run `yarn workspace @pogramy/api prisma:migrate`
- `yarn workspace @pogramy/api dev` — API with reload on http://localhost:4000 (`/graphql`, `/health`, `/api/auth/*`); in development, auth emails (verification, magic link, password reset) are printed to the console
- `yarn workspace @pogramy/api prisma:seed` — development data: real padel clubs in Warszawa and Trójmiasto, dev players (`ola@example.com` … , password `pogramy-dev-password`) with clubs, availability and relationships; refuses to run in production
- `yarn workspace @pogramy/api prisma:migrate` — create and apply migrations locally (`--create-only` to hand-edit SQL first); `prisma:deploy` applies them in production
- `yarn workspace @pogramy/api prisma:generate` / `prisma:validate` — Prisma client (also generated on install) / schema check
