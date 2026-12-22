---
name: feature-slice
description: Build a Pogramy feature across the stack — a new or changed GraphQL query or mutation from schema.graphql through the API service and resolver to the web api layer and screen. Use when a use case (e.g. GAME-04) needs new data or a new action, before writing any of its code.
---

# Feature slice

Contract first, then API, then web. Each step says where the code goes; the CLAUDE.md files say how it is written.

## 0. Before code

- Find the use case in `docs/use-cases.md` and its rules in `state-diagrams.md` and `decisions.md`; check it is in v1 (`docs/product-scope.md`).
- A new screen or a new placement on a screen needs an agreed mockup first: boards on the design canvas, on a page for the topic, never only local screenshots; without one, stop and ask.
- A slice touches more than three files: write the plan (files, approach, rules it bends) and wait for approval.
- A database change comes first, with the `prisma-migration` skill.

## 1. Contract — `packages/graphql-schema/schema.graphql`

- The query or mutation, its types and inputs; new business errors as `ErrorCode` values.
- A type backed by a Prisma model gets a mapper in `codegen.ts`.
- `yarn codegen`.

## 2. Validation — `packages/validation/src/<domain>.ts`

- A zod schema for the input (`<name>Schema`), exported through `src/index.ts`, with Polish messages; limits exported as constants for the UI.

## 3. API — `apps/api/src/<domain>/`

- Business rules in a service function taking `db`, the viewer id and the parsed input. Several rows changed → one `db.$transaction`. A broken rule → `DomainError(code)`.
- The resolver in `src/graphql/resolvers.ts` stays thin: `parseInput(<schema>, args)`, `viewerIdOf(context)` or `adminOnly(…)`, then the service. The viewer must be a party, the owner or an admin; suspended and deleted players are absent.
- A field resolved per row uses a DataLoader from `src/graphql/loaders.ts`, never a query per row.
- Notifications and emails go through a pg-boss job: idempotent (event + recipient), re-reading the state before acting.
- `<feature>.integration.test.ts` next to the service, with `test/harness.ts` (`startApp`, `signInCookie`, `graphql`, `resetDatabase`): the main path, every `ErrorCode` the service throws, and a viewer who may not do it.

## 4. Operation — `packages/graphql-client/src/operations/<domain>.graphql`

- Only the fields the screen uses (SR-API-03 limits the query size). `yarn codegen`.

## 5. Web data — `apps/web/src/api/<domain>/`

- A query: `queryOptions` in `queries.ts`, its key starting with the domain (`["ratings", …]`); re-export the types modules need.
- A mutation: one hook in `mutations.ts` that invalidates or updates every query the change affects.
- Error codes get their messages at the form through `inlineFailure` / `failureMessage` from `src/api/errors.ts`; a new zod message gets an entry in `src/shared/lib/validation-messages.ts`.

## 6. Screen — `apps/web/src/modules/<domain>/`, route in `src/routes/`

- As in `apps/web/CLAUDE.md`: route `loader` with `ensureQueryData` and `useSuspenseQuery` for data the screen needs first; loading, error and empty states; both themes; every text through Lingui.
- `yarn workspace @pogramy/i18n extract`, then fill `en.po`.

## 7. Demo world, docs, finish

- `apps/api/src/demo/world.ts` shows the feature (D-106).
- Docs as affected: use case, state diagram, domain model, glossary; the decision in `decisions.md`; `security.md` when the operation exposes data or acts on another player.
- Finish with the `handover` skill.
