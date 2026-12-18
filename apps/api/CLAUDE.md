# apps/api

Fastify 5 + Apollo Server 5 (`@as-integrations/fastify`), Prisma 7 on PostgreSQL, pg-boss for background jobs, Resend for email.

## Modules

- ESM only, `module`/`moduleResolution: nodenext`: relative imports need the `.js` extension (`from './invitations/service.js'`).
- Prisma Client is imported from the generated output (`src/generated/prisma`), not from `@prisma/client`, and is created with the `@prisma/adapter-pg` adapter.

## Layers

- Resolvers stay thin: parse input, check who is asking, call a domain service, map the result.
- Business rules live in domain services (e.g. `src/invitations/`). They follow `docs/state-diagrams.md` and `docs/use-cases.md`; cite the use-case ID or decision in a comment only where the rule is not obvious.
- State changes that touch several rows (accept, reschedule, team complete, block, account closure) run in one `prisma.$transaction`.

## GraphQL

- `packages/graphql-schema/schema.graphql` is the source of truth; resolver types come from codegen. Change the schema first, then the resolvers.
- Business-rule violations throw `DomainError(code)` from `src/graphql/errors.ts` (`extensions.code` from `ErrorCode`). No other error shapes.
- Validate mutation input with `parseInput(schema, input)`; it throws `VALIDATION_FAILED` with the invalid fields.
- A database constraint that means a business rule (e.g. the invitation overlap exclusion → `SLOT_TAKEN`) is mapped in `CONSTRAINT_CODES` in `errors.ts`, not caught in resolvers.
- A GraphQL type backed by a Prisma model gets a mapper in `packages/graphql-schema/codegen.ts` (`mappers`), so its resolvers receive the Prisma row.
- Authorization in every resolver: the viewer must be a party to the invitation, the owner of the record, or an admin. Suspended and deleted players are treated as absent.

## Database

- After changing `schema.prisma`: `yarn workspace @pogramy/api prisma:migrate --name <change>` and `prisma:generate`.
- Constraints Prisma cannot express (CHECK, partial unique, exclusion) go into the migration SQL by hand, in a new migration marked "Hand-written". Never edit an applied migration: Prisma checks its checksum.
- Never hard-delete players: account deletion anonymises the row (D-019).

## Environment and logging

- Read configuration only through the zod-validated env module (`src/env.ts`).
- Log with the Fastify logger (pino).

## Background jobs

- pg-boss jobs must be idempotent: deduplicate on event + recipient (see notifications in `docs/tech-stack.md`).
- A job re-reads the current state before acting (an invitation may have been cancelled since the job was scheduled).
