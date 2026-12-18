---
name: prisma-migration
description: Change the Pogramy database schema. Use before editing apps/api/prisma/schema.prisma for a new or changed model, field, enum, index or constraint. Covers naming, the migration with hand-written SQL, Prisma Client generation, GraphQL mappers, personal data, seed and demo world, and CI's migrations check.
---

# Prisma migration

Run commands from the repository root. The local database must be running (`docker compose up -d`, port 5433).

## 1. Before editing

- Read the entity in `docs/domain-model.md`. A new field holding personal data needs its reason in `docs/decisions.md` (SR-DATA-05).
- A changed enum also changes `packages/graphql-schema/schema.graphql`: values are `UPPER_SNAKE_CASE`, identical in both.

## 2. Edit `schema.prisma`

Follow the existing models:

- tables and columns in `snake_case` through `@@map` / `@map`; models and fields in PascalCase / camelCase,
- ids `String @id @default(uuid(7)) @db.Uuid`, foreign keys `@db.Uuid`,
- timestamps `DateTime … @db.Timestamptz(3)` (UTC); availability times as minutes from midnight, Europe/Warsaw,
- an `@@index` for every foreign key that queries filter on.

Then `yarn workspace @pogramy/api prisma:validate`.

## 3. Create the migration

- `yarn workspace @pogramy/api prisma:migrate --create-only --name <change_in_snake_case>`
- Read the generated SQL. If it would lose data (a dropped column or table, a changed type, a new `NOT NULL` column without a default on a table with rows), stop and ask the user how existing rows should migrate.
- Constraints Prisma cannot express (CHECK, partial unique index, exclusion) are added at the end of the file, each under `-- Hand-written: <reason or decision ID>` (example: `20261117130000_player_bio`).
- A CHECK violation already becomes `VALIDATION_FAILED`. A named constraint that stands for a business rule (e.g. the overlap exclusion → `SLOT_TAKEN`) gets its `ErrorCode` in `CONSTRAINT_CODES` in `apps/api/src/graphql/errors.ts`.
- Never edit a committed migration (Prisma checks its checksum; a hook blocks it). Add a new one.

## 4. Apply and generate

- `yarn workspace @pogramy/api prisma:migrate` applies it locally.
- `yarn workspace @pogramy/api prisma:generate` (Prisma 7 does not generate on `migrate dev`).
- CI's migrations check: `yarn workspace @pogramy/api prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code`

## 5. Follow-ups in code

- A model exposed in GraphQL: a mapper in `packages/graphql-schema/codegen.ts` (`mappers`), then `yarn codegen`.
- A field with personal data: cleared in `anonymisePlayer` (`apps/api/src/players/account.ts`) and asserted in `account.integration.test.ts` (SR-DATA-01, D-019).
- Development data in `apps/api/prisma/seed.ts` when dev players need it; the demo world in `apps/api/src/demo/world.ts` (D-106).

## 6. Docs and finish

- `docs/domain-model.md` for entities, fields and relationships; `docs/security.md` when personal data or a security constraint changes.
- Finish with the `handover` skill. API integration tests apply every migration to an empty Postgres (Testcontainers), so `yarn verify` also proves the migration runs from scratch.
