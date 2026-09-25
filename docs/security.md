# Pogramy — security and privacy requirements

Last updated: 2026-09-25

Verifiable requirements for the security of the system and the privacy of players, in one place. Before a release every requirement is `verified`, or listed under "Accepted risks" with a reason.

How this document relates to the others:

- `decisions.md` says **why** something was chosen. Each requirement here links to its decision.
- This document says **what** must hold and **how we check it**.
- `CLAUDE.md` (section Security) keeps the short everyday coding rules.

Rules:

- IDs are `SR-<AREA>-<NN>`. They are never reused or renumbered; a dropped requirement stays with status `dropped` and a reason.
- Any change that touches authentication, authorization, personal data or the API surface updates this document in the same change.
- **Status:** `planned` → `implemented` (in code) → `verified` (the check in the "Verified by" column exists and passes). `dropped` for requirements no longer needed.
- **Verified by:** an automated test (named once it exists), a CI step, or a manual pre-release check.

## Authentication and sessions (AUTH)

Better Auth (D-045). Most items harden its defaults or close classes of vulnerabilities it has had (links in "Source").

| ID         | Requirement                                                                                                                                                                                                    | Source                                                                                    | Verified by                                                       | Status  |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------- |
| SR-AUTH-01 | Better Auth core with only the `magicLink` and `expo` plugins. Adding a plugin requires reviewing its security advisories and an entry here.                                                                   | D-045                                                                                     | Manual: review of the auth config                                 | planned |
| SR-AUTH-02 | Sign-up only with email + password, Google or Apple. Magic link signs in existing accounts only (`disableSignUp`).                                                                                             | D-011, ACC-01, ACC-02                                                                     | Integration test                                                  | planned |
| SR-AUTH-03 | Email + password sign-in requires a verified email (`requireEmailVerification`). An unverified account registered with someone else's email gives no access, also after the owner signs in with a magic link.  | [GHSA-qq9h-g4jm-xgf3](https://github.com/advisories/GHSA-qq9h-g4jm-xgf3)                  | Integration test (pre-account hijacking scenario)                 | planned |
| SR-AUTH-04 | Account linking only for Google and Apple, only when the email is verified on both sides; different emails are never linked. Defaults kept (`requireLocalEmailVerified`), `allowDifferentEmails` not enabled.  | [GHSA-g38m-r43w-p2q7](https://github.com/advisories/GHSA-g38m-r43w-p2q7)                  | Integration test                                                  | planned |
| SR-AUTH-05 | `trustedOrigins` lists exact origins (web app, app scheme); no wildcards in production. Redirects (`callbackURL`) to any other origin are rejected, including scheme-less and `//` URLs.                       | Better Auth advisories 12.2024, 02.2025, 07.2025 (open redirect, `trustedOrigins` bypass) | Integration test                                                  | planned |
| SR-AUTH-06 | Auth endpoints are rate limited, with limits stored in the database (not in memory, so a deploy does not reset them) and the real client IP resolved behind the Railway proxy.                                 | Better Auth advisories 12.2025, 05.2026 (rate limit bypass)                               | Integration test; manual check on the deployed API                | planned |
| SR-AUTH-07 | Web session cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, set by `api.<domain>` for the parent domain.                                                                                                         | tech-stack.md (Web)                                                                       | Integration test (`Set-Cookie` attributes)                        | planned |
| SR-AUTH-08 | Mobile session only in `expo-secure-store` (Expo plugin); never in AsyncStorage or logs.                                                                                                                       | D-045                                                                                     | Manual: code review                                               | planned |
| SR-AUTH-09 | Links carrying a token (magic link, email verification, password reset) are `https://` links to our domain, opened as universal links / App Links; a token or session never travels in a custom-scheme URL.    | D-045                                                                                     | Integration test (link format); manual check on devices           | planned |
| SR-AUTH-10 | Tokens are single-use and short-lived: magic link 5 minutes (Better Auth default); email verification and password reset with an explicit expiry.                                                              | D-045                                                                                     | Integration test (reuse and expiry)                               | planned |
| SR-AUTH-11 | Suspended and deleted accounts cannot sign in; suspension and deletion revoke all their sessions.                                                                                                              | D-019, D-020, D-034                                                                       | Integration test                                                  | planned |
| SR-AUTH-12 | A password reset revokes the player's other sessions.                                                                                                                                                          | D-045                                                                                     | Integration test                                                  | planned |
| SR-AUTH-13 | Passwords hashed with scrypt (Better Auth default). Minimum and maximum length follow NIST SP 800-63B; no composition rules. Exact values decided at implementation.                                           | D-045                                                                                     | Integration test (length limits)                                  | planned |
| SR-AUTH-14 | Deleting an account linked to Apple revokes its Sign in with Apple tokens: the app asks for Apple re-authentication, the API exchanges the fresh authorization code and calls `appleid.apple.com/auth/revoke`. | App Store requirement for Sign in with Apple; D-045 (Better Auth does not do it)          | Integration test with a mocked Apple endpoint; manual on a device | planned |
| SR-AUTH-15 | Password reset and magic link requests answer the same whether or not the email exists.                                                                                                                        | Account enumeration                                                                       | Integration test                                                  | planned |

## Authorization (AUTHZ)

| ID          | Requirement                                                                                                                                           | Source                        | Verified by                                                      | Status  |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------- | ------- |
| SR-AUTHZ-01 | Deny by default: every GraphQL operation requires a session unless the contract marks it "public". The list of public operations is explicit in code. | schema.graphql (conventions)  | Integration test iterating over all operations without a session | planned |
| SR-AUTHZ-02 | "Admin only" operations check the role in one shared guard, not ad hoc in each resolver.                                                              | schema.graphql, ADM-01…ADM-05 | Integration test iterating over admin operations as a player     | planned |
| SR-AUTHZ-03 | An invitation, its thread and its ratings are available only to its two parties; admins see them only through a report (SEC-02, GAME-13).             | D-021, D-031, D-020           | Integration test (a third player gets `NOT_FOUND`)               | planned |
| SR-AUTHZ-04 | A block works both ways everywhere: available players, club players, profiles, game invitations, friend requests, follows (D-020).                    | D-020, D-037                  | Integration test per entry point                                 | planned |
| SR-AUTHZ-05 | Suspended players cannot perform any operation (follows from SR-AUTH-11, since they have no session).                                                 | D-034                         | Covered by the SR-AUTH-11 test                                   | planned |

## Privacy rules of the product (PRIV)

| ID         | Requirement                                                                                                                                                                                                                                                                                     | Source              | Verified by                                                                  | Status  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------- | ------- |
| SR-PRIV-01 | Individual ratings are visible only to the player who gave them; everyone else sees aggregates only.                                                                                                                                                                                            | D-031               | Integration test; manual review of `schema.graphql`                          | planned |
| SR-PRIV-02 | A blocked player cannot learn about the block from the app or the API: no notification; the "invitation cancelled" push looks like any other cancellation; errors return `NOT_FOUND` instead of `BLOCKED`; `Invitation.reason` shows `BY_INVITER` or `BY_INVITEE` instead of `BLOCKED` (D-046). | D-020, D-037, D-046 | Integration test (as the blocked player: invite, profile, invitation reason) | planned |
| SR-PRIV-03 | Other players never see a player's email or other contact data; the `Player` type is the public profile.                                                                                                                                                                                        | D-012, PRO-03       | Manual review of `schema.graphql`; integration test                          | planned |
| SR-PRIV-04 | Invite link tokens have at least 128 bits of randomness, are single-use and revocable; the preview shows only the creator's public profile.                                                                                                                                                     | D-014               | Integration test                                                             | planned |
| SR-PRIV-05 | Push and email content does not include more personal data than the notification needs. The "new message" push carries a preview of about 100 characters; on Android the message channel is private on the lock screen (D-047).                                                                 | D-047               | Manual review of notification templates and channel config                   | planned |

## Personal data and GDPR (DATA)

| ID         | Requirement                                                                                                                                                                                                                                              | Source        | Verified by                              | Status  |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ---------------------------------------- | ------- |
| SR-DATA-01 | Account deletion anonymises the player in one transaction: personal fields cleared, sessions, sign-in accounts and push devices deleted, relationships removed (D-019, D-037).                                                                           | D-019, D-037  | Integration test                         | planned |
| SR-DATA-02 | Logs never contain tokens, secrets or personal data (emails, names, message bodies): pino redaction for `authorization` and `cookie` headers and auth request bodies.                                                                                    | CLAUDE.md     | Unit test of the logger config           | planned |
| SR-DATA-03 | Acceptance of the terms and privacy policy is recorded at sign-up (`termsAcceptedAt`).                                                                                                                                                                   | ACC-01        | Integration test                         | planned |
| SR-DATA-04 | The privacy policy lists every processor of personal data: Railway, Resend, Expo Push Service, Cloudflare, Apple, Google.                                                                                                                                | tech-stack.md | Manual pre-release check                 | planned |
| SR-DATA-05 | We collect only the data in `domain-model.md`; a new personal field needs a reason in the decision log.                                                                                                                                                  | D-019         | Manual review of `schema.prisma` changes | planned |
| SR-DATA-06 | A daily retention job deletes data as set out in D-048: game invitations that never became a game and message bodies after 90 days, reports 12 months after resolution, expired sessions and tokens daily, delivered outbox notifications after 30 days. | D-048         | Integration test of the retention job    | planned |
| SR-DATA-07 | Account deletion deletes the bodies of the player's messages at once; a report from a thread keeps its own copy of the thread.                                                                                                                           | D-048, D-019  | Integration test                         | planned |
| SR-DATA-08 | The privacy policy states the retention periods and that deleted data leaves backups as they rotate.                                                                                                                                                     | D-048         | Manual pre-release check                 | planned |

## API hardening (API)

| ID        | Requirement                                                                                                                                                      | Source                                   | Verified by                                 | Status      |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------- | ----------- |
| SR-API-01 | Introspection and the Apollo Sandbox are off in production (Apollo defaults with `NODE_ENV=production`).                                                         | tech-stack.md (Open)                     | Integration test with `NODE_ENV=production` | implemented |
| SR-API-02 | Stack traces are not returned in production errors.                                                                                                              | —                                        | Integration test with `NODE_ENV=production` | implemented |
| SR-API-03 | GraphQL query depth and complexity limits.                                                                                                                       | tech-stack.md (Open)                     | Integration test                            | planned     |
| SR-API-04 | Mutations are rate limited per player and per IP (`@fastify/rate-limit`), stricter for those that notify other players (invitations, messages, friend requests). | tech-stack.md (Open), D-034 (harassment) | Integration test                            | planned     |
| SR-API-05 | CORS allows only our web origins, with credentials.                                                                                                              | —                                        | Integration test                            | planned     |
| SR-API-06 | Apollo CSRF prevention stays on (the default), so GraphQL cannot be called by a simple cross-site form or `GET`.                                                 | —                                        | Integration test                            | implemented |
| SR-API-07 | Every mutation input is validated with zod, including length limits on free text (messages, reports, names).                                                     | D-021                                    | Integration test per mutation               | planned     |
| SR-API-08 | The API refuses to start with invalid environment variables.                                                                                                     | D-043                                    | Unit test of `parseEnv`                     | implemented |

## Infrastructure and configuration (INFRA)

| ID          | Requirement                                                                                                                                                                              | Source                | Verified by              | Status      |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ------------------------ | ----------- |
| SR-INFRA-01 | Secrets only in environment variables (Railway), never in the repository; `.env` files are ignored by git (secret scanning: SR-REPO-02).                                                 | —                     | Manual pre-release check | implemented |
| SR-INFRA-02 | TLS everywhere; HSTS on the web and API domains.                                                                                                                                         | D-010                 | Manual pre-release check | planned     |
| SR-INFRA-03 | The production database is reachable only over Railway's private network.                                                                                                                | D-010                 | Manual pre-release check | planned     |
| SR-INFRA-04 | Database backups are on, and a restore has been tested at least once before release.                                                                                                     | D-010                 | Manual pre-release check | planned     |
| SR-INFRA-05 | Production runs with `NODE_ENV=production` (Apollo defaults and auth rate limiting depend on it).                                                                                        | SR-API-01, SR-AUTH-06 | Manual pre-release check | planned     |
| SR-INFRA-06 | Two-factor authentication on every account with access to code, data or releases: GitHub, Railway, Cloudflare, Resend, Expo, Apple Developer, Google Play Console, the domain registrar. | —                     | Manual pre-release check | planned     |

## Dependencies (DEP)

| ID        | Requirement                                                                                    | Source | Verified by | Status      |
| --------- | ---------------------------------------------------------------------------------------------- | ------ | ----------- | ----------- |
| SR-DEP-01 | The lockfile is committed and CI installs with `--immutable`.                                  | D-042  | CI          | implemented |
| SR-DEP-02 | Automated dependency security updates (Dependabot or Renovate).                                | D-045  | CI          | planned     |
| SR-DEP-03 | CI fails on known high or critical vulnerabilities (`yarn npm audit`).                         | D-045  | CI          | planned     |
| SR-DEP-04 | Better Auth security advisories are watched; high and critical ones are patched within a week. | D-045  | Manual      | planned     |

## Repository (REPO)

GitHub settings live outside the code, so they are checked by hand: Settings → Code security, Settings → Rules, Settings → Actions.

| ID         | Requirement                                                                                                                                                                                 | Source      | Verified by                          | Status      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------ | ----------- |
| SR-REPO-01 | Private vulnerability reporting is on; `SECURITY.md` in the repository root points reporters to it.                                                                                         | SECURITY.md | Manual: GitHub settings check        | planned     |
| SR-REPO-02 | Secret scanning with push protection is on.                                                                                                                                                 | SR-INFRA-01 | Manual: GitHub settings check        | planned     |
| SR-REPO-03 | Dependabot alerts are on (automated updates: SR-DEP-02).                                                                                                                                    | SR-DEP-02   | Manual: GitHub settings check        | planned     |
| SR-REPO-04 | A ruleset on `main` blocks force pushes and deletion. Pull requests with required CI checks: see "Accepted risks".                                                                          | —           | Manual: GitHub settings check        | planned     |
| SR-REPO-05 | GitHub Actions workflows run with a read-only `GITHUB_TOKEN` (`permissions: contents: read`) unless a job needs more; third-party actions (outside `actions/*`) are pinned to a commit SHA. | —           | Manual review of `.github/workflows` | implemented |

## Clients (CLIENT)

| ID           | Requirement                                                                                                          | Source       | Verified by                         | Status  |
| ------------ | -------------------------------------------------------------------------------------------------------------------- | ------------ | ----------------------------------- | ------- |
| SR-CLIENT-01 | Web: a Content Security Policy and security headers (Cloudflare `_headers`); user content is never rendered as HTML. | —            | Manual pre-release check; lint rule | planned |
| SR-CLIENT-02 | Web: external links opened in a new tab use `rel="noopener noreferrer"`.                                             | CLAUDE.md    | Lint rule                           | planned |
| SR-CLIENT-03 | Mobile: universal links (iOS) and App Links (Android) are verified for `pogramy.pl` (AASA and `assetlinks.json`).    | D-014, D-045 | Manual check on devices             | planned |
| SR-CLIENT-04 | Mobile and web bundles contain no secrets, only public configuration.                                                | —            | Manual review                       | planned |

## Process (PROC)

| ID         | Requirement                                                                                                                                      | Source | Verified by              | Status  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ------------------------ | ------- |
| SR-PROC-01 | Before release, this list is reviewed against OWASP ASVS Level 1 (see below); gaps become new requirements or accepted risks.                    | —      | Manual pre-release check | planned |
| SR-PROC-02 | Attack scenarios for authentication (SR-AUTH-03, -04, -05, -10) run as integration tests in CI, so a library update cannot silently reopen them. | D-045  | CI                       | planned |

## Review against OWASP ASVS

[OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) (Application Security Verification Standard) is an external checklist of security requirements. Level 1 is the baseline for any application. It serves as a cross-check that this list has no blind spots, not as a second list to maintain.

When: once before release (SR-PROC-01), and again after a larger change to authentication or data handling.

How: go through the Level 1 requirements chapter by chapter; for each one that applies, find the `SR-` entry that covers it. Record gaps as new requirements or accepted risks, and note the ASVS version and date of the review here.

Reviews: none yet.

## Accepted risks

| Risk                                                                                                                      | Why accepted                                                                                                                                                                                                                                    | Source     |
| ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| The rated player can infer who rated them: there is one rater per game.                                                   | The aggregate keeps ratings from other players; hiding the rater from the rated player is impossible.                                                                                                                                           | D-031      |
| Changes are pushed to `main` directly, without pull requests or required CI checks; a red CI run does not block anything. | One developer: a required pull request adds friction without a second reviewer. CI still runs on every push. Revisit when anyone else gets write access to the repository (then extend SR-REPO-04 with required `check` and `migrations` jobs). | SR-REPO-04 |

## Open questions

1. **Follows.** Whether a followed player can see who follows them, and whether they can remove a follower (D-012, to clarify).
