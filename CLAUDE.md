# Pogramy

Mobile-first app that helps padel players find a missing player for a game, or a regular partner. It works alongside Playtomic: courts are booked where they always are; Pogramy only finds the player. Built by one developer, 10–20 hours a week.

## Documentation — read before changing behaviour

| File | Use it for |
| --- | --- |
| `docs/product-scope.md` | What v1 does and what is deliberately out of scope |
| `docs/decisions.md` | Decision log (D-001…). Reasons and rejected options |
| `docs/glossary.md` | One name per concept in UI, docs and code |
| `docs/use-cases.md` | Use cases with IDs (e.g. `GAME-04`) used in issues, business rules |
| `docs/state-diagrams.md` | Lifecycle of `Invitation` and `AttendanceCheck` |
| `docs/domain-model.md` | Entities, relationships, derived values |
| `docs/tech-stack.md` | Stack, monorepo layout, notifications, infrastructure |

The physical model is `apps/api/prisma/schema.prisma`; the API contract is `packages/graphql-schema/schema.graphql`.

## Working rules

- Stay within v1. If a change touches anything under "Deliberately out of scope for v1" in `docs/product-scope.md`, say so explicitly and do not add it quietly.
- Prefer the simplest solution to build and maintain alone. Every new service or dependency needs a one-sentence justification.
- Say so when an idea is weak or contradicts an earlier decision.
- Record new product or technical decisions in `docs/decisions.md` (date, decision, reason, rejected options, status). Newest entry on top.
- When behaviour changes, update the affected docs in the same change (use cases, state diagrams, domain model, glossary).

## Language

- Everything in the repository is in English: code, identifiers, comments, docs, commit messages.
- The UI is Polish-first with an English version. UI copy quoted in docs is Polish with an English gloss.

## Conventions

- TypeScript everywhere; Yarn 4 workspaces (`nodeLinker: node-modules`).
- Prisma 7: `prisma-client` generator with an explicit `output`; the database URL lives in `apps/api/prisma.config.ts`; PostgreSQL through `@prisma/adapter-pg`.
- Database tables and columns in `snake_case` (`@@map` / `@map`); models and fields in camelCase/PascalCase.
- Enum values in `UPPER_SNAKE_CASE`, identical in Prisma and GraphQL. Docs write them in camelCase (`pending` → `PENDING`).
- Timestamps in UTC (`timestamptz`); availability windows as local wall-clock time (Europe/Warsaw), minutes from midnight.
- Players are never hard-deleted — deletion anonymises the account (D-019).
- Business-rule errors are GraphQL errors with `extensions.code` from the `ErrorCode` enum.
- Game invitation state changes that touch several rows (accept, reschedule, team complete, block, account closure) run in one transaction.

## Commands

To be added once the monorepo is scaffolded.
