---
name: review-changes
description: Review Pogramy code when the user asks for a review — the uncommitted changes by default, or a commit, branch or files they name. Reports a short summary and numbered fixes with before/after snippets, then applies only the numbers the user picks. Changes no file before the user picks.
---

# Review changes

## 1. Scope

- The target the user named. Without one: the uncommitted changes (`git status --short`, `git diff HEAD`, untracked files). If there are none, ask what to review.
- Commits: `git log --oneline <base>..HEAD` and `git diff <base>..HEAD`, e.g. the last three → `<base>` = `HEAD~3`. Uncommitted changes are not part of it unless the user says so.
- Read the CLAUDE.md of every workspace the target touches, and the use cases, state diagrams and decisions behind the changed behaviour.

## 2. Review

Look for what lint, typecheck and tests do not catch:

- correctness against `docs/use-cases.md`, `state-diagrams.md` and the decisions they cite,
- API: authorization in every resolver, several rows changed in one `db.$transaction`, business errors as `DomainError(code)`, no query per row,
- web: placement (`routes` / `modules` / `shared` / `api`), loading, error and empty states, both themes, phone / tablet / desktop, texts through Lingui,
- security (`docs/security.md`): personal data, logging, access to another player's data,
- the CLAUDE.md rules on names, comments and UI (no control that does not work, no pre-filled choices, no copy the design did not ask for),
- missing tests, docs or demo world updates for changed behaviour.

When the target touches authentication, uploads, moderation or the API, run the `security-reviewer` subagent on the same target and add its findings to the list of fixes.

Confirm each finding in the code before reporting it; leave out what you cannot confirm. Do not change files in this step.

## 3. Report

1. A short summary: what the change does and its overall state.
2. Proposed fixes as a numbered list, most serious first. Each one: `file:line`, the problem, the rule or ID it breaks (e.g. `SR-DATA-01`, D-077, a CLAUDE.md rule), and a before/after snippet.
3. Ask which numbers to apply (e.g. `1,3,7`).

## 4. Apply

- Apply only the numbers the user picked, nothing else alongside them.
- Finish with the `handover` skill.
