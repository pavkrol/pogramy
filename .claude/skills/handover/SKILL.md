---
name: handover
description: Finish a change in Pogramy before reporting it done. Use at the end of every code or docs change, before saying the work is finished or committing. Runs the CI checks, checks docs, demo world and translations, compares screens with mockups, and writes the handover message.
---

# Handover

Work through the steps in order. Skip a step only when it clearly does not apply, and say so in the handover.

## 1. Scope

- `git status --short` and `git diff --stat`: the files this change touched. Changes the user made before the task are not part of it.
- Re-read the CLAUDE.md of every workspace the change touches and check the diff against each rule, not only what lint catches: names, comments, UI rules (no control that does not work, no pre-filled choices, no copy the design did not ask for).

## 2. Generated code and migrations

- A `.graphql` file changed → `yarn codegen` ran and the generated files are part of the change.
- `schema.prisma` changed → a new migration exists, `prisma:generate` ran, and CI's migrations check passes:
  `yarn workspace @pogramy/api prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code`

## 3. Docs, demo world, translations

- Behaviour changed → `docs/use-cases.md`, `state-diagrams.md`, `domain-model.md`, `glossary.md` as affected.
- A product or technical decision → a new entry on top of `docs/decisions.md`.
- Authentication, authorization, personal data or the API surface → `docs/security.md` (`SR-…`).
- New dependency → its one-sentence reason in `docs/tech-stack.md`. New environment variable → env schema and `.env.example`.
- New or changed feature → `apps/api/src/demo/world.ts` (D-106).
- UI texts changed → `yarn workspace @pogramy/i18n extract`, then every new entry in `packages/i18n/locales/en.po` filled.

## 4. Checks

- `yarn verify` (Docker must be running). If it fails, fix and run it again; never hand over a failing run.

## 5. Screens

For every screen the change adds or alters:

- Reuse running dev servers (`curl -sf localhost:4000/health`, `curl -sf localhost:5173`). If you start one, note its PID and stop only that PID; never stop processes by port.
- Sign in as a dev player (`ola@example.com`, `pogramy-dev-password`).
- Screenshot phone 390×844, tablet 820×1180 and desktop 1280×800, plus a narrow desktop (~1024 px wide) and a short window (~700 px high). Light theme at every size, dark theme at phone size.
- A screen with a mockup: put the screenshots next to the mockup boards and list every difference.

## 6. Handover message

In this order:

1. What changed, by file or area.
2. Which checks ran and their result; anything skipped and why.
3. `Differences from the mockup:` and a list, or `none` — when a screen with a mockup changed.
4. `Deviations from CLAUDE.md:` and a list, or `none`. Always the last part, never omitted.

Do not commit unless asked; a commit message is one line. Never push.
