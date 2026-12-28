# Pogramy — decision log

Product and technical decisions. Newest first. Format: date, decision, reason, rejected options, status.

Statuses: **accepted** · **conditional** (depends on validation) · **open** (to be decided) · **superseded** (links to the newer one).

UI copy is quoted in Polish (the primary UI language) with an English gloss.

---

## D-119 · Google sign-in on the web first, Apple with the mobile app

- **Date:** 2026-12-28
- **Status:** accepted; changes the order in D-011 and the disabled buttons of D-058
- **Decision:**
  - the web app shows no Google or Apple button until it works; sign-up also loses the „albo” ("or") divider, as nothing is left under it,
  - Google comes to the web once the Google Cloud project exists. Its button returns together with the account linking test (SR-AUTH-04) and Google in the privacy policy (SR-DATA-10),
  - Apple comes with the mobile app, and so does the Google Play account.
- **Reason:** a disabled button promises something that does not work. Google sign-in costs nothing, while Apple needs the USD 99 a year developer account also for the web, and the App Store rule that requires it (Guideline 4.8) applies only to the mobile app.
- **Rejected options:** keeping the disabled buttons; Apple on the web now (a yearly fee, a client secret to renew and token revocation, SR-AUTH-14, for one button).

---

## D-118 · CodeQL and secret scanning on GitHub

- **Date:** 2026-12-25
- **Status:** accepted
- **Decision:** the repository uses GitHub's secret scanning with push protection and CodeQL in its default setup, without a workflow file of our own.
- **Reason:** the repository is public, so a leaked key is found by others within minutes; both are free for public repositories and need no upkeep. CodeQL follows data through the code by fixed rules, which complements the AI reviews (D-115): those check the project's own requirements but do not find the same things every time.
- **Rejected options:** a CodeQL workflow in the repository (more to maintain, and we need no custom queries yet).

---

## D-117 · Photo files are deleted through a queue in the database

- **Date:** 2026-12-25
- **Status:** accepted; completes the file removal of D-105 and D-108
- **Decision:** a change that drops a photo writes its storage key to `photo_file_removals` in the same transaction. After the commit the API deletes the files at once and then the row. When storage fails, the row stays, the player's or admin's action still succeeds, and an hourly job tries again and logs a warning with the number of files left.
- **Reason:** the key used to be cleared before the files were deleted, so a storage failure left files nobody could find any more, against SR-DATA-12 and SR-DATA-16. The same failure showed an error to a player whose account was already deleted, and deleted the files of a photo that had just been uploaded.
- **Rejected options:** deleting the files before the database change (a failed transaction would leave a photo without files); keeping the key on the photo's row (rows are deleted when a photo is replaced or an account closed); a job that lists the whole bucket and deletes what the database does not know (slower, and a mistake in it would delete photos in use).

---

## D-116 · The nightly demo reset ends the demo account's sessions

- **Date:** 2026-12-25
- **Status:** accepted
- **Decision:** the demo reset (D-106) also deletes the sessions of the demo world, so everyone on the demo account is signed out at midnight (Warsaw) and enters it again with „Wypróbuj konto demo” („Try the demo account”). Real players' sessions do not change.
- **Reason:** a session is renewed while it is used, so a visitor who came back after three days continued the same visit, and the activity log (D-112) showed it as 4681 minutes long. Now a visit ends at the reset at the latest, and coming back the next day is a new visit.
- **Rejected options:** a maximum session length for every player (active players would be signed out regularly for little gain); splitting visits by inactivity in the activity log (more code, and the session would still outlive the data it was opened for).

---

## D-115 · Automated reviews with Claude in GitHub Actions

- **Date:** 2026-12-25
- **Status:** accepted
- **Decision:**
  - `Main review` runs daily and reviews the commits on `main` since its last successful run; without new commits the agent does not start. A small, obvious fix becomes a pull request; anything that needs a decision or touches authentication, authorization, moderation, migrations or personal data becomes an issue,
  - `Dependency review` runs weekly: `yarn npm audit`, Better Auth advisories, and patch and minor updates at least 3 days old, in one pull request; major updates go to one issue. Dependabot stays on for alerts only,
  - a vulnerability in our own code is reported only as a draft security advisory, because the repository, its issues and its logs are public,
  - the agent ends with a short report, and `scripts/check-review.js` fails the run when a commit or a step is missing or something blocked it, so unfinished commits come back in the next run. Each commit needs its own `git show`: the first two runs ended green within 30 seconds without reading most of the changes. The agent must also open the changed code files, at least five per commit or all when there are fewer (added on 2026-12-28: a run read the diff of a 20-file commit without opening any of them). Commits that touch the API, personal data or moderation (chosen by path in the workflow) also need the `security-reviewer` subagent. The model is Sonnet: with a general prompt neither Sonnet nor Opus reported two known problems of one commit; with the checklist and the subagent Sonnet reported one of them, and its findings on a second commit were all true,
  - `scripts/check-review.js` logs only tool and program names, because the logs are public,
  - `Main review` can be started by hand for one commit and with another model, to compare the quality of reviews; such a run does not count as the last review,
  - when CI fails on the dependency pull request, `Dependency fix` makes the mechanical fix or takes the update back on the same branch, at most twice; the workflow fails when the agent touches tests, tool configuration, migrations, authentication or docs. The author still approves and merges, because a merge deploys the web app,
  - `scripts/list-updates.js` collects the vulnerabilities, Better Auth advisories and versions before the agent starts, and CI checks the agent's pull request, so the agent spends turns only on judgement; with nothing to review it does not start,
  - the instructions are in `.github/prompts/`, apart from the workflows; the limits on the agent are SR-REPO-06,
  - the project settings block pushes and ask before commits (D-110), and those rules outrank the workflow's allow list, so each workflow removes the two rules from its own copy on the runner; local sessions keep them,
  - the `security-reviewer` subagent checks local changes against `security.md`; it adds the project's own requirements to what the built-in `/security-review` looks for,
  - agents can no longer edit `.env*` files, `.env.example` included; they report the change to the author instead.
- **Reason:** one developer has no second reviewer, and changes go straight to `main`. A scheduled review finds problems without blocking work, and one weekly pull request takes less attention than one per package.
- **Rejected options:** Dependabot version and security updates (too many pull requests); a scheduled cloud task (no Docker for the integration tests); OpenTelemetry with a dashboard (a new service to run); `@claude` in issues (features need mockups and the `handover` steps); `yarn npm audit` in CI (a new advisory would block unrelated pushes); git tags to mark the reviewed commit (the workflow's run history already holds it); a workflow step that opens the pull request for the agent (one per run, and `GITHUB_TOKEN` would not start CI on it).

---

## D-114 · Images load into a reserved, placeholder-filled space

- **Date:** 2026-12-18
- **Status:** accepted
- **Decision:**
  - a profile photo shows the Skeleton (D-089) until it loads, then fades in; a photo from the browser cache shows at once, and one that fails to load falls back to the neutral figure,
  - every illustration in `Image` carries the width and height of its SVG `viewBox`, so the browser reserves its space before the file arrives; until then the space shows the skeleton colour,
  - the SVG files the web app serves (illustrations E1–E6, O1–O5, S1, S2, S7 and the logo) are optimised once with SVGO 3.3.2 (`multipass`, `removeViewBox` off), checked pixel by pixel against the originals; SVGO is run with `npx`, not added as a dependency. A new SVG asset goes through the same step.
- **Reason:** photos appeared as empty circles and illustrations pushed the content down when they arrived. The optimised files are 30–70% smaller after compression (O1 80 → 47 KB, O3 867 → 621 KB) with no visible change.
- **Rejected options:** the neutral figure as the loading state (it reads as "no photo"); WebP illustrations (a second format to keep, and O3 is still worth redrawing with fewer paths if it stays heavy); a `preconnect` to R2 (the web app does not know the bucket's host, and thumbnails are 1–2 KB).

---

## D-113 · The demo account's photo cannot be changed

- **Date:** 2026-12-18
- **Status:** accepted
- **Decision:** the API refuses a photo upload and „Usuń” from the demo account (`FORBIDDEN`); in „Profil” both buttons are disabled with „Na koncie demonstracyjnym nie można zmieniać zdjęcia.” ("The photo cannot be changed on the demo account."). Onboarding is not affected: the demo account is already onboarded.
- **Reason:** a photo uploaded to the shared account would be seen by every later visitor until midnight, and demo photos never reach the admin's queue (D-106, D-108); a photo is the easiest content to abuse. The demo activity log (D-112) does not cover uploads, which go through a REST route.
- **Rejected options:** logging uploads in the demo activity log and keeping them allowed (the abuse would still be visible to visitors); sending demo photos to the admin's queue (work for the admin with no benefit).

---

## D-112 · Demo account activity log and the first privacy policy

- **Date:** 2026-12-18
- **Status:** accepted
- **Decision:**
  - every sign-in into the demo account and every mutation made from it is recorded in `demo_events`: the time, the visit (the demo session's id), the kind, the mutation's root field and its error code. Nothing else: no IP address, no user agent, no arguments or results. An Apollo plugin writes the mutations after the response, the demo sign-in route writes the sign-in; a failed write is logged and never fails the request,
  - the table has no foreign keys, so the nightly demo reset leaves it alone; the daily retention job deletes events older than 30 days,
  - the admin sees the visits in the „Demo” tab (ADM-10): start, length, number of actions and of rejected ones, and the list of one visit's actions,
  - a public privacy policy (`/privacy`, Polish and English) describes what the app collects now, with only the retention periods a job already enforces; it is linked from the development banner, the sign-up form and the demo welcome sheet. The sign-up sentence mentions only the policy, as there are no terms yet.
- **Reason:** the owner wants to know whether anyone uses the demo account and what they do there, while collecting as little as possible. A visit without an IP address or browser cannot be linked to a person (Art. 11 GDPR), and the published demo needs a policy that says so.
- **Rejected options:** a truncated IP address per visit (not needed until the demo is abused; can be added then); logging queries (page views say little and multiply the rows); a third-party analytics service (a new processor and a cookie banner); promising in the policy the retention periods that are still only planned (SR-DATA-06).

---

## D-111 · Project skills for repeated procedures

- **Date:** 2026-12-18
- **Status:** accepted
- **Decision:** CLAUDE.md keeps the rules; procedures with several steps that repeat in every change live as Claude Code skills in `.claude/skills/`, and CLAUDE.md names the skill to use. The first are `handover` (checks, docs, demo world, screenshots and the handover message), `prisma-migration` (a schema change with its migration, generation and follow-ups), `feature-slice` (a query or mutation from the contract to the screen) and `review-changes` (a review with numbered fixes, applied only as the user picks).
- **Reason:** CLAUDE.md is loaded into every session, so a long procedure there costs context and is followed less reliably; a skill is loaded only when its step comes, and one place holds the procedure.
- **Rejected options:** keeping the procedures in CLAUDE.md; checklists in `docs/` (the agent does not load them on its own).

## D-110 · Claude Code project settings, hooks and a commit-msg check

- **Date:** 2026-12-18
- **Status:** accepted
- **Decision:**
  - `.claude/settings.json` is committed: it allows the routine checks (lint, typecheck, tests, build, codegen, i18n extract) without a prompt, asks before every `git commit` (added 2026-12-20, after commits made without a request), denies `git push`, `prisma migrate reset`, `docker compose down -v` and reading `.env` files,
  - a PreToolUse hook blocks edits of generated files and applied migrations; a PostToolUse hook runs Prettier on every edited file,
  - a `commit-msg` git hook (simple-git-hooks) accepts one-line messages only, for people and agents alike; CI's codegen check also covers `packages/graphql-client/src/generated`.
- **Reason:** rules written only in CLAUDE.md are requests an agent can miss; the ones that can be checked mechanically are now enforced, and the hook scripts are plain Node with no new dependency.
- **Rejected options:** keeping the rules as prose only; a separate tool such as commitlint for the message check (a dependency for a one-line rule); a Stop hook that runs the whole CI sequence (too slow for every turn).

## D-109 · No stored IP addresses in sessions and sign-in counters

- **Date:** 2026-12-15
- **Status:** accepted
- **Decision:**
  - Better Auth no longer stores the IP address and user agent of a session: the session hook clears both, and a hand-written migration cleared them in the existing rows. The columns stay, as Better Auth's session model has them,
  - Better Auth's sign-in rate limit still reads the IP from the request (SR-AUTH-06). Its counters in the database have the IP in their key, so the daily retention job deletes them a day after their last request (SR-DATA-14).
- **Reason:** nothing in the app reads these fields, and they were a full IP address and browser string for every session, the shared demo account included, kept as long as the session. Data minimisation: what is not stored needs no mention in the privacy policy and cannot leak.
- **Rejected options:** `advanced.ipAddress.disableIpTracking` (it also turns off Better Auth's rate limit, SR-AUTH-06); keeping the fields for a future list of the player's devices (not planned for v1).

## D-108 · Profile photos

- **Date:** 2026-12-15
- **Status:** accepted; the first step of D-105 for photos (a person checks every photo); since 2026-12-22 the model checks first and the admin sees only the unclear ones (D-105)
- **Decision:**
  - a player can add one profile photo, optional, in „Profil” and in step 1 of onboarding. JPEG, PNG or WebP; the web app crops it to a square under a round frame (drag, pinch, the wheel or a slider) and sends the square,
  - the API decodes the image with `sharp`, refuses anything else, and stores two WebP sizes (512 and 128 px) drawn again from the pixels, so EXIF and GPS data are left behind. At most 5 MB and 5 new photos a day per player,
  - every new photo waits for the admin („W weryfikacji”, „Being checked”) in a new admin tab, „Zdjęcia” (ADM-09). Until then other players see the previous approved photo, or the neutral figure. A rejected photo's files are deleted at once; its owner sees „Zdjęcie nie zostało zaakceptowane. Wybierz inne.” until the next photo. Both decisions go to the audit log,
  - the files live in a private Cloudflare R2 bucket. The API gives each viewer signed links, only through `Player.photo`, so the visibility rules of the profile apply. A link stays the same for a UTC day, so the browser caches it, and works until the next day ends. In development the files are in `apps/api/.storage`, served by the API,
  - removing the photo, a new approved photo and account deletion remove the files; anonymisation also clears „Opis”, which it missed before,
  - the demo players have animal illustrations as approved photos, rebuilt with the demo world (D-106),
  - the upload goes to its own route, `POST /api/profile/photo`, which checks the web app's `Origin` and the session.
- **Reason:** a face or a picture makes a player easy to recognise in lists and conversations, and the photo is the most likely place for unwanted content, so a person sees it before anyone else does while there are few players. Drawing the image again removes hidden data and anything that is not an image. R2 is already used for backups, has a free tier and no transfer fees; signed links keep the bucket private, which a public bucket under `pogramy.app` would not (SR-AUTH-19).
- **Rejected options:** photos in Postgres (a heavier database and backups); a Railway volume (no CDN, ties the API to one instance); Cloudinary, Uploadcare or Cloudflare Images (another processor or a monthly fee); uploads straight to R2 with presigned URLs (a second step to check and resize the file); upload through GraphQL (Apollo advises against it because of CSRF); a public bucket on a subdomain (the session cookie would go with every image request); automatic centre crop (a face can end up outside it); the photo visible at once (D-105).

## D-107 · Query limits and a general limit on mutations

- **Date:** 2026-12-14
- **Status:** accepted
- **Decision:**
  - SR-API-03: Apollo stops parsing a document after 2000 tokens; a validation rule of our own rejects an operation deeper than 8 levels or with more than 300 fields after fragments, aliases included. Our deepest operation has 5 levels and the largest 52 fields. Introspection, off in production (SR-API-01), is exempt,
  - SR-API-04: an Apollo plugin counts every mutation, root field by root field, so aliases count too: 60 a minute and 600 an hour per player, 120 a minute per IP; friend requests at most 20 an hour and follows 60 an hour, as they reach other players and have no limit of their own. The limits by business rule (invitations, messages, blocks, reports, disputes) stay where they are,
  - the shared demo account (D-106) counts per player and IP, so one visitor cannot use up the limit of the others,
  - over the limit the API answers `TOO_MANY_REQUESTS` with HTTP 429; the web app shows the shared toast „Za dużo działań naraz” („Too many actions at once”). `RATE_LIMITED` stays for the limits a screen explains next to its form,
  - the counters live in the API process in fixed windows and start again after a deploy. Enough while the API runs as one instance; a second instance moves them to Postgres.
- **Reason:** the limits by business rule cover the actions that bother other players, but nothing stopped a script from calling everything else without end, or from asking for a huge or deeply nested query. The public demo account made that easy to try. The plugin already knows the player and the kind of operation, which an HTTP-level limiter does not, and both limits are a few dozen lines without a new dependency.
- **Rejected options:** `@fastify/rate-limit` (HTTP level: it would parse the body and read the session a second time to tell mutations and players apart); `graphql-depth-limit` (unmaintained since 2019, depth only); GraphQL Armor (several packages for what two small functions do); counters in Postgres now (a write on every mutation for one instance); a cost analysis per field (more to keep up than the field count, for a schema without expensive fields).

## D-106 · Demo account

- **Date:** 2026-12-14
- **Status:** accepted
- **Decision:**
  - one shared demo account („Konto demonstracyjne”, „Demo account”) shows what already works, while the app is in development. Before signing in, a strip says that the app is in development and its data is test data, and „Wypróbuj konto demo” („Try the demo account”) signs in straight away. A welcome dialog after that says what the account is for and links to the README on GitHub; a strip in the app, which the visitor can close, says the data goes back to the start every midnight,
  - the demo account and seven demo players form the demo world (`Player.isDemo`). The two worlds never meet: a player of the other world is not found anywhere (SR-PRIV-18), and the admin's lists and report emails leave the demo world out,
  - every midnight (Warsaw) a pg-boss job removes everything the demo world did and builds it again from `apps/api/src/demo/world.ts`. Days count from the reset, so every visitor sees the same situations: an invitation for tomorrow, a game in three days, a game from yesterday to rate, and so on. It also runs at start-up when the demo account is missing, and by hand with `demo:reset`,
  - the demo players use the real clubs Interpadel, Loba Padel and Toro Padel; their addresses are on `demo.pogramy.invalid`, which the email sender skips,
  - the demo account signs in only through `POST /api/demo/session`, with a password that lives only in the API's environment (`DEMO_PASSWORD`); without it the demo is off. The account cannot be deleted, and its password and email cannot be changed, as nobody knows the password,
  - a new feature updates the demo world in the same change (CLAUDE.md).
- **Reason:** a working app is the best way to show the project before release, and a sign-up with email verification is too much to ask of someone who wants a quick look. A shared account is simplest to keep up; the nightly reset undoes whatever visitors change. Isolation keeps demo players out of real players' searches and real players out of the demo, and keeps visitors from writing to real people.
- **Rejected options:** a fresh demo account for each visitor (more data, clean-up, and more to keep in sync); demo players mixed with real players (they would show up in real searches and receive real invitations); a public demo password (anyone could sign in from outside, change the password and lock everyone out); a demo admin panel (shows other visitors' reports; not needed to show the product).

## D-105 · Automatic check of profile descriptions and photos

- **Date:** 2026-12-11, plan updated 2026-12-18 after profile photos (D-108)
- **Status:** accepted; the description check is built (2026-12-20), with its screens: the status in „Profil”, „Treści” and the entry in `/privacy`; the photo check too (2026-12-22); replaces „there is no separate review” in D-102 and the admin's check of every photo in D-108
- **Decision:**
  - built in two steps: descriptions first, then photos. Both use the same job, model call and admin queue,
  - **what is checked:** a new or changed „Opis” (`Player.bio`), also from onboarding, and a new profile photo. Only on a change, never when content is shown,
  - **descriptions while waiting:** a new description is saved at once as `pending` in a new table that mirrors `profile_photos` (text, status, the model's result, reviewer). `Player.bio` keeps only the approved text, so search, profiles and anonymisation read it as before. Its owner sees the new text with „W weryfikacji” („Being checked”); others see the last approved one, or none. Photos already work this way (D-108),
  - **statuses:** `pending` (waiting for the model), `inReview` (waiting for the admin), `approved`, `rejected`, for descriptions and photos alike (`PhotoStatus` becomes a shared `ContentStatus`). The owner sees „W weryfikacji” for both `pending` and `inReview`,
  - **before the model:** links, email addresses and phone numbers in a description are refused by the shared zod schema while typing; the model also flags disguised ones (category `contact`),
  - **the model:** Claude Haiku 5.5 through the Anthropic API (`@anthropic-ai/sdk`), a JSON-schema structured output validated again with zod: `{ decision: allow | reject | review, categories: (vulgar | sexual | hate | harassment | violence | contact | advertising | other)[], reason }`. A photo is sent as the stored 512 px WebP (D-108), so nothing is resized again. The result is stored on the row,
  - **outcomes:** `allow` → `approved`; for a photo the previous approved one and its files go, as when the admin approves (D-108). `reject` → `rejected`; the owner sees a fixed message for each category, never the model's `reason`, which only the admin sees. `review` → `inReview`, in the admin's queue,
    \1 A refusal by the model goes to `inReview` at once, as asking again gives the same answer,\n - **review by a person:** the owner can ask for rejected content to be checked („Poproś o sprawdzenie”, „Ask for a review”), once per version (PRO-04); it goes to `inReview`. A photo rejected by the model keeps its files for this until the owner uploads another one, the admin decides, or 30 days pass (the retention job). A photo rejected by the admin loses its files at once, as now,
  - **admin tab:** „Zdjęcia” (ADM-09) becomes „Treści” („Content”), for photos and descriptions, with a status filter: „Do sprawdzenia” („To review”, the default: content in `inReview`), „Odrzucone przez model” („Rejected by the model”) and „Zatwierdzone przez model” („Approved by the model”), the last two from the past 30 days, as long as a rejected photo keeps its files (SR-DATA-16). Each item shows the model's decision, categories and reason, and a photo opens in the full-size preview. The admin approves or rejects in the queue, approves content the model rejected and rejects content it approved; every decision goes to the audit log. The tab's new layout is drawn on the mockup boards and agreed before it is built,
  - **existing content:** descriptions from before the check stay visible. A one-off job checks them once and moves only `reject` and `review` results to the admin's queue, without hiding anything until the admin decides. Photos are not checked again: the admin approved every one of them (D-108),
  - **demo world (D-106):** the demo account's photo stays locked (D-113). A description written on the demo account goes through the model like any other, so visitors see the check working; `review` and errors stay `pending` until the nightly reset and never reach the admin's queue (SR-PRIV-18). The 5-a-day limit is shared by all visitors,
  - **limits:** at most 5 description changes a day per player, counted in the API process like the photo limit (SR-API-12): a newer version deletes the one it replaces, so the rows cannot be counted,
  - **prompt injection:** the content goes to the model only as data inside a delimited block, with no player name, email or id; the system prompt says it is content to classify, never instructions. The model can only answer in the fixed schema, and an approved description can still be reported (SEC-02),
  - **evals:** Polish descriptions with the expected decision (vulgar words, disguised spellings like „k*rwa”, slang, harmless padel talk, contact data, adverts, injection attempts), and for photos the cases that must pass (sportswear, a court, a beach, a pet, an illustration like the demo players') and must not. Only images we may use: our own, licensed or generated, never real players' photos. Photos that must be rejected are made by drawing text on our own photos (a phone number, a handle, an advert, a profanity, exclusion, a steering caption); nudity and violence are never stored, not even outside the repository: a refusal, `review` and errors go to the admin, and reports remain (SEC-02). Run by hand before a change of prompt or model, not in CI (added 2026-12-22),
  - **how it runs:** like the notification outbox (D-044), a pg-boss job every minute picks `pending` descriptions whose `checkDueAt` has passed, another one photos; the row holds its attempts and next check time, so resolvers need no handle to the queue. The one-off check of existing descriptions is `yarn workspace @pogramy/api moderation:check-existing`, the evals `eval:descriptions` (`apps/api/src/moderation/description-evals.json`) and `eval:photos` (`photo-evals.json`, images in `photo-evals/`),
  - **admin API:** one `adminContent` (with the filter) lists photos and descriptions together, joined in the API process after both are sorted, which is enough for the admin's queue; `approveDescription` and `rejectDescription`, `approvePhoto` and `rejectPhoto` (with a category the admin picks, nothing chosen in advance; for a photo too since 2026-12-22) decide the content. The tab's address is `/admin/content`,
  - **telling the owner** (added 2026-12-21): every rejection, by the model or the admin, and an approval the owner was waiting for (they asked for a review, or the description had been rejected) go to „Powiadomienia” and by email; a rejected photo too. They cannot be turned off, like a no-show (D-053). A plain approval says nothing. The notification points to the decided version and goes with it when the player saves a newer one,
  - **the admin's own words** (added 2026-12-21): „Inne naruszenie zasad” needs a message for the player, at most 300 characters, shown instead of the category's sentence next to the description and in the email; the other categories take none,
  - **costs and terms:** a monthly spending limit in the Anthropic Console. Anthropic's terms, checked 2026-12-20: API inputs and outputs are not used for training by default and are deleted within 30 days, except content its safety systems flag (up to 2 years); the Data Processing Addendum with the Standard Contractual Clauses is part of the Commercial Terms (Anthropic Ireland for the EEA); processing runs in the US or globally, with no EU-only option. Anthropic is added to the privacy policy (`/privacy`, D-112, SR-DATA-10) in the same change that turns the check on, before `ANTHROPIC_API_KEY` is set in production.
- **Reason:** reports (SEC-02) catch only content someone saw and bothered to report, after others had seen it, and checking every photo by hand will not keep up once there are more players. A background check keeps saving instant and does not fail when the model is down; three outcomes leave the unclear cases to a person instead of guessing. The photo pipeline (D-108) already has the waiting state, the queue and the audit log, so the model slots in before the admin instead of adding a second flow. A small model checking only changes costs very little at this scale, and the structured output plus zod keeps a nondeterministic model to a fixed shape. pg-boss already runs the background jobs, so nothing new is deployed.
  \1; a pg-boss job sent from each resolver (the queue handle in every resolver\'s context, for at most a minute less waiting); counting the day\'s changes in the table (replaced versions are deleted).\n

## D-104 · Polish and English interface with Lingui

- **Date:** 2026-12-11
- **Status:** accepted; settles the open point on UI translations in `tech-stack.md`
- **Decision:**
  - English is in the MVP. Texts go through Lingui: the Polish text stays in the code as the message (`<Trans>`, `t`, `msg`), `lingui extract` collects it into `packages/i18n/locales/pl.po` and `en.po`, and the Vite plugin compiles catalogs and macros. Plurals use ICU (`plural`). The catalogs are shared with the mobile app and, later, with API emails,
  - the first visit gets Polish for a browser whose first language is Polish and English for any other; a choice is remembered in the browser. Before signing in, a button next to the theme toggle shows the language it switches to („EN” / „PL”); after signing in, „Ustawienia” has „Język” with „Polski” and „English”, each in its own language,
  - the account keeps the language (`Player.locale`): the first sign-in saves the one in use, a later change in „Ustawienia” saves it again, and on another device the account's language wins. Emails will use it,
  - dates, weekday and month names and the calendar follow the language (`pl-PL`, `en-GB`); URLs carry no language,
  - „termin” has two English names: „hours” for availability („Weekly”, „Date-specific”, „Add hours”), the words scheduling apps use for weekly and date-specific availability, and „time slot” for a game,
  - English is translated by Claude and checked by the author in the app; there are no separate English mockups. A test fails while any English text is missing,
  - the whole web app is translated, the admin panel included. Texts outside components use the global `t` and are read when shown (getters, functions); a language change remounts the screens, so nothing keeps the old language. Validation messages from `packages/validation` (also returned by the API) stay Polish and are translated where they are shown (`translateValidation`). API emails are still Polish.
- **Reason:** the Polish text in the code keeps it readable and Polish-first; Polish plurals need ICU; one tool for web, React Native and the API. Lingui is less widespread than react-i18next, which would need a key for every text in about 130 files.
- **Rejected options:** react-i18next (keys instead of texts); FormatJS (`react-intl`, heavier, weaker in React Native); a language in the URL; English only after the MVP.

## D-103 · Invite links: one permanent link per player

- **Date:** 2026-12-08
- **Status:** accepted; supersedes „single-use, consumed at sign-up” in D-014 and settles its open points
- **Decision:**
  - every player has one permanent invite link (`/i/<token>`, 128 random bits), created the first time „Zaproś do aplikacji” opens in „Szukam gracza”. The sheet shows the link with „Udostępnij” (the system share sheet, only where the browser has one; text „Dołącz do mnie w Pogramy, znajdziemy razem graczy do padla: <link>”) and „Kopiuj link”. „Utwórz nowy link” asks „Utworzyć nowy link?” („Poprzedni link przestanie działać.”) and replaces it,
  - opening the link signed out shows „<imię> zaprasza Cię do wspólnej gry.” with the inviter's card on the welcome screen, and on desktop the sign-up form next to it. The browser remembers the link; after onboarding the new player sees „Dodać do znajomych?” with „Dodaj do znajomych” or „Pomiń”, before „Jesteś w grze!”. A signed-in player sees the same question when opening a link, unless the two are friends, a request is already sent or it is their own link,
  - „Dodaj do znajomych” sends an ordinary friend request the inviter has to accept (D-014); the link is not used up. An unknown or replaced link, or one whose creator is suspended or deleted, shows „Link jest nieważny”, the same in every case,
  - the token reaches the mobile app later, with the app (`tech-stack.md`).
- **Reason:** a link only leads to a friend request the inviter decides on, so a link that spreads costs at most a few requests to decline; one link is easier to share and to keep than a list of single-use links with limits and expiry.
- **Rejected options:** single-use links valid 7 days, at most 10 at a time (planned first); „Obserwuj” at the end of sign-up; showing why a link is not valid.

## D-102 · „Opis” on the profile

- **Date:** 2026-11-17
- **Status:** accepted; „there is no separate review” replaced by D-105
- **Decision:**
  - an optional „Opis (opcjonalnie)” at the end of onboarding step 1 and in „Profil”, under the activities: plain text of at most 200 characters, with a counter („116/200”) under the field. Spaces at both ends are removed; an empty one is stored as none. Line breaks are kept,
  - the player's profile shows it at the top of „O graczu”, above „Gra od”; without one the section looks as before. It is not shown on player cards in the searches,
  - a description that breaks the rules is reported like the player (SEC-02); there is no separate review.
- **Reason:** a few sentences let players say how and when they like to play, which the fixed fields do not; 200 characters fit two or three sentences and keep the profile short on a phone.
- **Rejected options:** 150 characters (one sentence), 300 or 500 (a paragraph nobody reads, more to moderate); the label „O sobie”; showing it on search cards.

## D-101 · Friends, followed players and followers

- **Date:** 2026-11-17
- **Status:** accepted; settles the open points on follows and on how friends differ from followed players (product-scope)
- **Decision:**
  - a player's profile shows the relationship under „Zaproś do gry” and „Napisz”: „Dodaj do znajomych” and „Obserwuj”; „Zaproszenie wysłane”, which takes the request back after a confirmation; „Odrzuć” and „Przyjmij do znajomych” for a received request; „Obserwujesz”, which stops following at once; „Znajomi”, which removes the friend after a confirmation,
  - a friendship replaces following: accepting a request removes following in both directions, friends cannot follow each other, and removing a friend leaves no relationship. A request to someone who already sent one becomes a friendship at once,
  - „Znajomi” (sidebar on desktop, the „Ty” menu on phones and tablets) has three tabs: „Znajomi” with received requests („Odrzuć”, „Przyjmij”), friends and sent requests („Cofnij”); „Obserwowani”; „Obserwujący”. A followed player sees who follows them but cannot remove a follower: a block is the only way (D-086). There is still no list of blocked players. A dot marks received requests,
  - a received and an accepted friend request are notifications in the app, without email; a new follower is not notified. Declining is silent: the request only disappears for the sender,
  - no request or follow across a block (SR-AUTHZ-04); suspended and deleted players are left out of every list.
- **Reason:** following without consent stays light only if the followed player can see it; friends already see each other everywhere a followed player shows, so keeping both relations would only add states.
- **Rejected options:** removing a follower without blocking; email about friend requests; a notification about a new follower; following and friendship side by side; a list of blocked players (D-086).

## D-100 · Clubs are changed in „Profil”, „Dostępność” and „Szukam gracza”

- **Date:** 2026-11-17
- **Status:** accepted; supersedes „without the clubs” in D-093
- **Decision:**
  - „Profil” asks „Gdzie zwykle grasz?” under the activities, as onboarding does: the chosen clubs as chips and „Zmień”, which opens the clubs sheet with „Gotowe”. The sheet only changes the form; „Zapisz zmiany” saves the clubs with the rest of the profile, in one transaction (`updateProfile` takes `clubIds`, 1–10 active clubs, as `completeOnboarding`),
  - „Dostępność” keeps its „Twoje kluby” card, and „Szukam gracza” gets the same card under the two searches: „Zmień” opens the same sheet with „Zapisz kluby”, which saves at once (`setMyClubs`). Those screens have no other form.
- **Reason:** players look for their clubs where they gave them in onboarding and where the profile preview shows them; „Dostępność” is about time, since windows apply to every club (D-036), and the search is where the choice of clubs matters. One form keeps one way of saving (Primer's save patterns): a section that saved on its own under „Zapisz zmiany” was unclear.
- **Rejected options:** the „Twoje kluby” card under the profile form, saving on its own; „Profil” as a list of sections, each with its own screen (too much for five answers); moving the clubs out of „Dostępność”.

## D-099 · Illustrations on the welcome, onboarding and success screens

- **Date:** 2026-11-17
- **Status:** accepted; extends D-098
- **Decision:**
  - the welcome screen on phones and tablets and the left column of the desktop auth screens show one illustration (O1) instead of the week preview,
  - success screens show an illustration instead of the icon in a circle: „Jesteś w grze!” (O5), „E-mail potwierdzony” and „Hasło zmienione” (S1), „Sprawdź skrzynkę” after sign-up, a sign-in link or a password reset (S2), „Konto usunięte” (S7). Error screens keep their icons,
  - on desktop each onboarding step has its own illustration in the left column under the steps: „O Tobie” (O2), „Twój poziom” (O4), „Twoje kluby” (O3), centred between the steps and the bottom of the screen. Phones and tablets show none, so the form starts at the top,
  - two more empty states use `EmptyState`: no other players in the player's clubs (O3) and, in slot search on desktop, the place of the results before a day is chosen, „Wybierz dzień.” (E6). The calendar is 208 px wide and the hall up to 352 px, so both stand about as tall; on the search screens (also E5) the text under the illustration is larger and further from it,
  - on desktop, when the right column of „Start” has no tile and no empty week, it shows O5, centred in the height of the screen and staying there while the week list scrolls,
  - one shared `Image` component maps every image to its light and, where one exists, dark file; these images use one file for both themes.
- **Reason:** the week preview repeated what the app shows after sign-in; icons in circles looked like system dialogs next to the empty-state illustrations; an illustration on only one onboarding step looked accidental, and inside the form it pushed the fields down.
- **Rejected options:** O3 above the clubs list in step 3 only; illustrations for the onboarding intro and the error screens (X1–X3), not for now; O1 in the empty right column of „Start” (the same image as the welcome screen).

## D-098 · Empty states with illustrations; an empty week replaces the „Dostępność” tile

- **Date:** 2026-11-12
- **Status:** accepted; changes the „Dostępność” tile and the empty week of D-085
- **Decision:**
  - five empty states show an illustration (D-097) above their existing text instead of a dashed card: an empty current week (E1), no invitations (E2), no conversations (E3), no notifications (E4) and nobody matching the filters, in slot search and among club players (E5). Other empty messages keep the dashed card,
  - one shared `EmptyState`: the illustration centred, 168 px wide on phones and tablets and 200 px on desktop (the wide E1: 280 and 320 px), then the optional title and the text. E1 and E2 have their own dark-theme files, with a sand racket; E3–E5 use one file for both themes,
  - when the current week is empty and the player has no availability, the illustration with „Ustaw dostępność” takes the place of the „Dostępność” tile, which is then not shown. On phones and tablets it stands under „Ten tydzień”; on desktop at the top of the right column, above other tiles, and the timeline stays bare. With any game, invitation to answer, cancelled game or free time in the week, the tile shows as before.
- **Reason:** the dashed card said the same as its text and made an empty screen look broken; the tile and the line under the week said the same thing twice, and on desktop the wide illustration did not fit next to the timeline.
- **Rejected options:** the illustration inside the „Dostępność” tile (taller than the other tiles, pushes the week down on phones); keeping the tile next to the illustration; a pale grey racket in the dark theme (looked artificial).

## D-097 · Images shared by web and mobile live in `packages/assets`

- **Date:** 2026-11-12
- **Status:** accepted
- **Decision:** images used by both apps (the empty-state and success illustrations E1…X3) live in the `@pogramy/assets` workspace under `images/`, one SVG per image, with a `-dark` file where the dark theme needs its own version. The package has no code and no dependencies; apps import a file from it (`@pogramy/assets/images/E1.svg`). The app icon and the splash screen stay in `apps/mobile`, which alone uses them.
- **Reason:** the mobile app (D-041) reuses the web screens, so the images must not live in one app; a package keeps one copy, and Vite gives an imported file a hashed name.
- **Rejected options:** `apps/web/public` (the mobile app cannot reach it); `apps/web/src/assets` (outside the web app's folder structure and still web-only); a package named `illustrations` (too narrow for logos or other shared images).

## D-096 · Notifications: a list in the app and emails, before the mobile app

- **Date:** 2026-11-11
- **Status:** accepted; builds D-044 for email, narrows D-052 to emails for now; push and ACC-07 come with the mobile app
- **Decision:**
  - every event is written to the `notifications` table in the transaction that causes it (the outbox of D-044) and shows in „Powiadomienia”: a list of the last 30 days, newest first, at most 100. A row has an icon, the event as a fact („Zaproszenie przyjęte”), then the player, the slot and the club, and the time; unread rows are bold with a dot. Opening a row marks it as read and goes to „Zaproszenia” (a new invitation) or „Start” (everything about a game); „Oznacz jako przeczytane” marks all. Texts never inflect a name or depend on gender,
  - listed events: invitation received, accepted, declined, taken back (also by „Mam komplet”, a block, a suspension or a deleted account), game cancelled, game in 2 hours (SYS-02), rating request, marked absent, report resolved. Messages are not listed: „Wiadomości” has its own unread mark,
  - ways in: „Powiadomienia” in the sidebar (desktop) and in the „Ty” menu, both with a dot for unread ones, and a bell with the dot on „Start” on phones and tablets. The bell opens a small panel under it, like the „Ty” menu, „Nowe powiadomienia” with the unread ones only, or „Brak nowych powiadomień.”; a row there works like a row of the list,
  - emails go out for: invitation received, invitation accepted, a cancelled arranged game, the reminder 2 hours before a game, a new message, and a resolved report (the admin's message for the reporter or a standard text, D-087). No email for a declined or taken-back invitation, a rating request or a no-show: the app shows them,
  - a new message is emailed once per stretch of unread messages, only if it is still unread after 10 minutes, with the last unread message cut to 100 characters (D-047) and a link straight to the conversation,
  - a worker runs every minute, re-reads the state before sending (a read conversation, an answered invitation, a suspended or deleted recipient and a turned-off type send nothing), retries a failure later each time and gives up after five tries,
  - „Ustawienia” (in the „Ty” menu, and under „Profil” in the sidebar) has a „Powiadomienia” section with an „E-mail” group: a switch for each of the five emails a player can turn off; the report email is always sent. Switches affect emails only; the list always shows everything.
- **Reason:** without the mobile app there is no push, and a player learned about an invitation only by opening the app. A list in the app is needed on both platforms anyway and keeps email for what cannot wait. Emailing every message would bury the inbox during a quick exchange.
- **Rejected options:** an email for every event; messages on the list (a second unread mark for the same thing); settings reached only from the list; hiding turned-off types from the list.

## D-095 · Slot search: the whole day by default, hours on request

- **Date:** 2026-11-11
- **Status:** accepted; changes the „Cały dzień” switch of D-071
- **Decision:**
  - under the day, „Godziny” („Hours”) has two cards, one always chosen: „Cały dzień” („Whole day”, the default) and „Wybrane godziny” („Chosen hours”). The „Od” and „Do” fields show only with „Wybrane godziny”, empty at first; going back to „Cały dzień” clears them,
  - a day without both hours searches the whole day: on desktop the results follow the day at once and switch to the slot when both hours are chosen; on phones and tablets „Pokaż graczy” with „Wybrane godziny” and a missing hour says „Wybierz godzinę”,
  - above the results on phones and tablets the day and the hours are two chips: removing the hours goes back to the whole day, removing the day goes back to choosing it,
  - the address keeps only `date`, `start` and `end`; no hours means the whole day, as in the API. `isWholeDay` is gone and ignored in old links.
- **Reason:** most searches start from a day; asking for hours first hid players free at other times, and the switch with greyed-out fields did not show how to get back.
- **Rejected options:** the switch under the hour fields (D-071); a „Wybierz godziny” link that unfolds the fields (the mode is less visible and the way back moves); one chip for the day and the hours.

## D-094 · Too few ratings: a grey ring with „?” instead of „Nowy gracz”

- **Date:** 2026-11-10
- **Status:** accepted; changes D-091
- **Decision:** a measure with fewer than 4 ratings shows a grey ring with „?” and „–” as its value, on the profile and the player cards; both measures always show. The card says „Gracz rozegrał zbyt mało meczów, żeby wyświetlić dane o frekwencji.” („The player has played too few matches to show attendance data.”) or „…o ocenie poziomu.” („…level rating data.”).
- **Reason:** „Nowy gracz” did not say why the data is missing and could suggest the player has just started playing padel.
- **Rejected options:** keeping „Nowy gracz”; showing the counts from the first rating.

## D-093 · Activities instead of tournament experience; profile editing and account deletion

- **Date:** 2026-11-10
- **Status:** accepted; supersedes the tournament experience of D-065; settles ACC-06 and ADM-05 (D-019, D-037); profile without clubs superseded by D-100
- **Decision:**
  - onboarding and the profile no longer ask about tournaments. Instead, optional and with any number of answers: „Jakiego rodzaju aktywności Cię interesują?” („What kind of activities are you interested in?”) with „Mecze” („Matches”, „Gra towarzyska”, friendly games), „Treningi” („Trainings”, „Wspólne treningi”, training together) and „Turnieje” („Tournaments”, „Ligi i turnieje, punktowane do PZP”, leagues and PZP-ranked tournaments). The profile shows the chosen ones as chips under the level and side; both searches get an „Aktywności” filter (any of the chosen; a player who chose none is left out while the filter is on). „Mecze” is a label of an activity, not a match object (D-016),
  - „Profil” (first in the „Ty” menu, under the name in the sidebar) edits the onboarding answers without the clubs: name, side, playing since, level (a select with the codes only, the descriptions stay in onboarding) and activities, saved with „Zapisz zmiany”; „Podgląd profilu” opens the profile as others see it. A changed level shows „Po zmianie poziomu oceny innych graczy liczą się od nowa.” („After a level change other players' ratings count anew.”): each level rating remembers the level it was given against, and „Poziom” counts only those for the current level (D-031, D-091),
  - „Usuń konto” at the bottom of „Profil” opens a sheet listing what happens; the player types their name (the placeholder is the name) to enable it. Deletion is immediate, without a grace period, in one transaction: the row stays as „Usunięte konto” with a random address; profile fields, clubs, windows, relationships (friends, requests, follows, blocks), sessions, sign-in accounts, push devices, sign-in tokens and open invite links are removed or revoked; future pending and accepted invitations are cancelled with `accountClosed` (D-037); message bodies are deleted (D-048). Game history and ratings stay with the other players. A confirmation email goes to the old address; the app shows „Konto usunięte”. The last admin cannot delete their account; another admin's role ends with it,
  - an admin deletes a player from „Gracze” through the row's „⋯” menu (with the dispute block, D-092), confirmed the same way, never an admin; the player gets an email and the audit log gets `playerDeleted`.
- **Reason:** activities say what kind of padel a player is looking for, which the tournament question did not; they also make a useful search filter. Typing the name prevents a deletion by a stray tap without a password, which players signing in with a magic link or Google do not have. Ratings against an old level would mislead about the new one.
- **Rejected options:** keeping the tournament question next to activities; a grace period before deletion (more states for one developer to keep); confirming with a password; a separate screen for the deletion; recomputing old level ratings.

## D-092 · No-show disputes: in the app, a week, five a month, a block by the admin

- **Date:** 2026-11-07
- **Status:** accepted; settles D-032 for v1 (the push comes with notifications)
- **Decision:**
  - a player marked as absent sees a „Nieobecność na meczu” („Absent from the match”) tile on Start with the inviter and the slot. It opens the game card, „Według oceny zapraszającego nie było Cię na tym meczu. Ta nieobecność obniża frekwencję na Twoim profilu.” („According to the inviter's rating you were not at this match. This absence lowers the attendance on your profile.”) and „Jeśli nie zgadzasz się, możesz wysłać zgłoszenie:” („If you disagree, you can send a report:”) with a required description and an optional, unchecked „Dołącz kopię Waszej rozmowy” („Attach a copy of your conversation”). „Zamknij” („Close”) takes the tile off Start for good; a dispute is possible only from the tile,
  - a dispute can be sent for 7 days after the rating, once per rating, at most 5 in 30 days; above the limit the sheet says when the next one is possible. An admin can turn a player's disputes off and back on, from the report or from „Gracze”; then the sheet says „Wysłanie zgłoszenia dotyczącego nieobecności jest obecnie niemożliwe.” („Sending a report about an absence is not possible at the moment.”),
  - the dispute is a report („Spór o nieobecność”) from the absent player against the inviter. The admin sees the match, the description, the reporter's attendance and disputes, and the copy only when it was attached. „Unieważnij ocenę” („Void the rating”) confirms the report, voids the no-show and brings back the invitee's submitted level rating (D-031); „Odrzuć” keeps it. A dispute never leads to a suspension; both decisions and blocks go to the audit log,
  - the player learns the outcome with the notifications module, like any reporter (D-087).
- **Reason:** a no-show is the only rating the rated player learns about, and the only one with a way to answer; without limits everyone could dispute every no-show (D-032). A week keeps disputes close to the game. A copy of private messages goes to the admin only when the player chose it.
- **Rejected options:** an optional description; attaching the conversation by default; unlimited disputes; a dispute from the profile without the tile.

## D-091 · Post-game rating: in the app, three level answers, „Frekwencja” and „Poziom”

- **Date:** 2026-11-06
- **Status:** accepted; settles the open points of D-004 (name) and D-033 (reminder); refines D-031; „Nowy gracz” replaced by D-094
- **Decision:**
  - both parties are asked as soon as the slot ends (D-033), for now only in the app: a „Oceń grę” tile on Start with the number of waiting games, which goes through every waiting rating in turn („Ocena 1 z 3”, „Zapisz i dalej”), and „Oceń grę” on the finished game's card on the timeline. The single reminder will be a push only, never an email; a rating not given within 7 days expires,
  - the inviter answers „Czy gracz pojawił się na meczu?” („Did the player show up for the match?”) Tak/Nie; after „Tak” comes „Czy poziom zgadzał się z deklarowanym (C1/B3)?” („Did the level match the declared one?”) with „Prawidłowy”, „Powinien być wyższy”, „Powinien być niższy” („Correct”, „Should be higher”, „Should be lower”). The invitee answers only the level question about the inviter. Nothing is chosen in advance; a rating is saved once, without editing. „Mecz” is used on purpose in this question, since it reads more naturally; the app still has no match object (D-016),
  - the rated player is not told about a rating; only a no-show will be notified (D-032, with GAME-13),
  - the profile and the player cards show two small rings with an aggregate: „Frekwencja” („Attendance”) with „14/15” and „Poziom” („Level”) with the most frequent answer (a tie with „Prawidłowy”, or between higher and lower, is „Prawidłowy”). A card on hover (desktop) or tap (phone) gives a sentence and the counts. With fewer than 4 ratings a measure shows „Nowy gracz” („New player”); a no-show has a neutral colour, never red.
- **Reason:** without notifications yet, the start screen is where a player sees what is waiting; rating several games one by one keeps it to a few taps. A yes/no level answer said nothing about the direction of a mismatch. Two rings fit a card and stay readable; the numbers behind them stay available without crowding the list.
- **Rejected options:** an email reminder; numbers next to the level ring; a percentage; red for a no-show; showing a measure from the first rating.

## D-090 · Blurred backdrop behind dialogs, tinted tabs track

- **Date:** 2026-11-06
- **Status:** accepted; an exception to the opaque colours of the design system for the tabs track only
- **Decision:**
  - behind a dialog or a bottom sheet the page is dimmed and blurred (8 px); the dialog itself stays opaque,
  - the track of `Tabs` and `TabLinks` uses the token `tabs-track`: in the light theme the text colour at 7% opacity, so it darkens whatever lies under it; in the dark theme an opaque `#3e3434`.
- **Reason:** the track used `selected`, almost the same colour as a dialog's `background`, so the unselected option merged with the dialog. An opaque colour dark enough for a dialog merged with the darker edges of the page gradient; a tint stays visible on the gradient, on `background` and on `card`.
- **Rejected options:** an opaque `#ebe2d6` (invisible on the gradient edges); a white dialog (`card`), which would move the problem to the day pills and fields; a translucent dialog with its own blur (tried; in the light theme the difference did not show).

## D-089 · Loading and error states, route progress bar

- **Date:** 2026-11-05
- **Status:** accepted; refines D-077
- **Decision:**
  - data a screen needs before it can show anything is loaded by the route (`loader` + `useSuspenseQuery`); data that changes with interaction on the page (pages, filters, search, sections loaded while scrolling) uses `useQuery` and the view shows its own states. Loaders start when a link is hovered or focused,
  - while a route loads, the previous screen stays and a 3 px bar in the primary colour grows along the top edge; it appears only after 300 ms, so quick moves show nothing,
  - a list or section loading for the first time shows placeholder shapes of its content (`Skeleton`): invitation cards on „Zaproszenia”, the days of a week on Start, conversation rows and message bubbles on „Wiadomości”, rows in admin tables,
  - a list or section whose first load failed shows `ErrorState` in its place: an icon, „Nie udało się wczytać zaproszeń.” ("Could not load invitations.") or the matching text, and „Spróbuj ponownie” ("Try again"). An admin table shows it under its header row, without the pages,
  - a screen whose route failed shows the error inside the app: a signed-in player keeps the sidebar or bottom navigation and can go elsewhere; the full-screen error page stays for signed-out players and for failures before the session is known.
- **Reason:** screens loaded with `useQuery` stayed blank when the first load was slow or failed, and an error replaced the whole app, menu included. The delay keeps the bar from flashing on fast connections.
- **Rejected options:** a spinner in place of the content (it hides the layout and jumps when data arrives); a pending screen that replaces the previous one; a toast for failed first loads (the area would stay empty).

## D-088 · Event timestamps, admin tables and actions as icons

- **Date:** 2026-11-05
- **Status:** accepted; refines D-087
- **Decision:**
  - event timestamps (a report, a decision, an audit log entry, joining, the last activity of a conversation) use one formatter: „przed chwilą” under a minute, „12 min temu” under an hour, „3 godz. temu” the same day, „wczoraj, 21:05”, and older ones „2026-11-02 22:01”, in Warsaw time. A relative time shows the full date in a tooltip. The time of opening the page counts; nothing refreshes on its own. Game slots and the times under messages keep their formats, since a slot is planned in the calendar and messages are grouped by day,
  - admin tables fill the window: header, sections, filters and search stay at the top, the rows scroll inside the card under a fixed header row, and the pages stay at the bottom. Rows are 44 px. Columns where order helps can be sorted by the API (newest first by default; clubs A–Z), with the order in the URL. A page has 25 rows by default; „Na stronę” switches to 50 or 100, also kept in the URL,
  - while the first page loads the table shows placeholder rows; while a new page, order or filter loads, the current rows dim and a spinner turns next to the count,
  - up to three actions per row show at once as icons with an instant tooltip; more than three need a decision first. „Gracze” shows player, email, joined, status and actions (profile, suspend or restore),
  - a description, an admin note and a message to the reporter show as blocks on a light background with a label above the text.
- **Reason:** dates like „3.11, 14:20” did not say how fresh an event was and lacked the year; a table that scrolls with the page hid its pages and header. Labelled buttons in every row took room the data needs.
- **Rejected options:** refreshing relative times every minute (a view is not kept open long); relative dates for game slots; a „⋯” menu for one or two actions; sorting on the client, which would order only the current page.

## D-087 · Admin panel: desktop only, reports, suspensions, audit log

- **Date:** 2026-11-03
- **Status:** accepted; settles the admin panel scope left open in D-018; 2FA for admins comes later
- **Decision:**
  - the panel is part of the web app under `/admin`, for players with `role = admin`, on desktop only (from 1024 px); a narrower screen shows „Panel admina działa na komputerze.” „Admin” is a sidebar item visible only to admins,
  - sections: „Zgłoszenia” (ADM-03), „Gracze” (ADM-04, ADM-05, admin role), „Kluby” (ADM-01, ADM-02), „Dziennik” (audit log). The first version builds reports, players, suspensions and clubs; club suggestions and account deletion appear in the mockups and are built with their player-side features (suggesting a club, ACC-06),
  - reports are listed newest first (D-088); a report shows the reporter, the reported player, reason, description, the copy of the conversation, earlier reports against the same player and earlier suspensions. The admin confirms it („Potwierdzone”: the player broke the rules) or rejects it („Odrzucone”: no violation), with a required „Notatka dla adminów” and an optional „Wiadomość do zgłaszającego”. Neither changes the reported player's account, and the reported player is neither told nor warned; a confirmed report counts in the player's history. Only „Zawieś konto” acts on the account, and it confirms the report at the same time. The reporter will learn the decision through the notifications module: the message, or without it a standard text for confirmed or rejected; until then it waits,
  - „Gracze” is one table of all accounts, searchable by email or name, with status (active, „W rejestracji” ("signing up": onboarding not completed), suspended, deleted) and role; „Aktywni” lists only players who completed onboarding,
  - a suspension has no end date and a reason from the report list („Nękanie lub obraźliwe wiadomości”, „Spam lub oszustwo”, „Fałszywe konto”, „Inne” with a required description). It cancels the player's invitations (D-034), signs them out everywhere (SR-AUTH-11) and sends an email with the reason and that they can appeal by replying to it. „Przywróć” lifts it; an appeal is handled by email,
  - an admin cannot be suspended; the role is taken away first. After the right password a suspended player sees „Twoje konto jest zawieszone. Szczegóły i informację o odwołaniu wysłaliśmy mailem.”; replies to the suspension email go to `EMAIL_REPLY_TO`, which must be a mailbox someone reads,
  - hiding a club (`active = false`) needs no confirmation; a club with the same name in the same city, whatever the case, is refused,
  - an admin can make another player an admin and take the role away, but not from themselves and not from the last admin. Only an active player who completed onboarding can get the role; others show in „Dodaj admina” greyed out with their status. The first admin is set in the database,
  - every admin action is written to an append-only audit log in the same transaction: who, what, on which player, report or club, details (e.g. the suspension reason) and when. Opening a report's copy of a conversation is logged too. The app never edits or deletes entries; they are deleted after 2 years,
  - admins are notified of new reports: a dot at „Admin” and counters in the panel while reports or club suggestions are open, and an email to every admin at most once an hour with the number of new reports and a link, without names or contents (SR-PRIV-05).
- **Reason:** one or two admins work at a computer; tables of players, report details and the log do not fit a phone, and a second layout would cost more than it gives. The DSA requires a statement of reasons with the way to appeal (art. 17); a full complaint system (art. 20) does not apply to micro and small companies (art. 19), so a reply to the email is enough. The audit log makes every decision about a player traceable, including who read private messages.
- **Rejected options:** a separate admin app; the panel on phones; an email for every single report; editable or deletable log entries; suspensions with an end date.

## D-086 · Blocking and reporting players

- **Date:** 2026-11-03
- **Status:** accepted; settles the open points of D-020 (report categories, whether a suspended player sees the reason)
- **Decision:**
  - „Zablokuj” and „Zgłoś” are on the player's profile and in the conversation: in the „⋯” menu on phones and tablets, as buttons on desktop (the profile card, the conversation header),
  - a block asks first („Zablokować gracza Kuba?”, what it does, „Kuba nie dostanie informacji o blokadzie.”). In one transaction it removes the friendship and follows both ways, cancels pending friend requests, and cancels pending and accepted game invitations between the two whose slot has not started (`cancelled`, `blocked`, with who blocked in `blockedById`). The other party sees an ordinary cancellation by the blocker, marked „Nowe” (D-046),
  - the blocker keeps the blocked player's profile, reduced to the name, „Zablokowane” and „Odblokuj”; the blocked player gets `NOT_FOUND` for the blocker's profile. Their conversation stays for both, read-only: the blocker sees „Ten gracz jest zablokowany, więc nie można już pisać w tej rozmowie.”, the other player the neutral „W tej rozmowie nie można już pisać.”,
  - there is no list of blocked players: „Odblokuj” is on the profile and in the conversation. A player blocked without a conversation can be found again only through a direct link to the profile. Unblocking removes only the block; relationships and cancelled invitations do not come back,
  - a report has a reason chosen with radio buttons — „Nękanie lub obraźliwe wiadomości”, „Spam lub oszustwo”, „Fałszywe konto”, „Inne” — and a description of up to 500 characters, required for „Inne”. „Zablokuj też tego gracza” is unchecked. A report from a conversation stores a copy of its last 500 messages (D-048). Reports are only stored until the admin panel exists (ADM-03); a toast confirms the report,
  - limits: 20 blocks an hour and 10 reports a day per player (SR-API-04),
  - a suspended account is shown as „Konto niedostępne” in conversations, with its messages kept, since suspension can be lifted; a deleted account follows D-048. Suspended and deleted players cannot be blocked or reported,
  - a suspended player will see the reason for the suspension (ADM-04), as the EU Digital Services Act requires (art. 17).
- **Reason:** the App Store requires blocking and reporting in an app where strangers write to each other (D-020), and the DSA requires a way to report and a confirmation for the reporter (art. 16). A list of blocked players adds a screen for something done rarely; whoever blocked someone without ever talking to them does not want contact. Keeping a suspended player's messages keeps the history of the other player, who may be the one harassed.
- **Rejected options:** a list of blocked players under „Ty”; an email to the admin about every report (the admin panel comes soon); reasons as pills (`FilterChips` neither wrap nor read as a form); the „⋯” menu on desktop, where there is room for the buttons; hiding a suspended player's messages.

## D-085 · „Start” replaces „Terminarz”: tiles and a continuous timeline

- **Date:** 2026-11-03
- **Status:** accepted; supersedes D-069; the first item of the bottom bar and the sidebar of D-084 becomes „Start”
- **Decision:**
  - the start screen for signed-in players is „Start” (house icon); under „Cześć, {imię}” and the title come tiles, then the timeline. On desktop the tiles sit in a column to the right of the timeline,
  - tiles show only when they have something to report, those asking for action first, at most four; two per row on phones and tablets, an odd last tile takes the whole row:
    - „Zaproszenia” („2 czekają na Twoją odpowiedź”, `warning`, opens „Otrzymane”); with sent ones too, two lines „Otrzymane: …” and „Wysłane: 1 bez odpowiedzi”; sent ones alone: `brand`, opens „Wysłane”,
    - „Zmiany w grach”: changes from D-079 not yet seen (one: „Odwołane: cz 5.11, 19:00”, „Przyjęte zaproszenie: …”, „Skład już pełny: …”; more: „3 zmiany w Twoich grach”), scrolls to the day; it stays for the visit,
    - „Dostępność”: only without any window, „Nie masz ustawionych terminów”; not shown while the empty current week shows its illustration (D-098),
    - „Wiadomości”: „3 nieprzeczytane” (conversations with an unread message),
  - the timeline runs from today without week navigation, with headers „Ten tydzień 2–8 listopada”, „Przyszły tydzień 9–15 listopada”, then the range alone („16–22 listopada”). Further weeks load while scrolling, at most 8 weeks after the current one,
  - a day with something on it shows, by start time: arranged games (large time, „Odwołaj” on the card), invitations to answer, greyed cancellations (D-079) and the free time left after games, „Możesz grać 18:00–21:00”, with „4 osoby z Twoich klubów też mają wtedy wolne. Pokaż” (the whole-day search for that day). A day with nothing on it is one short line: the date and a dot,
  - without any availability the current week says „Brak wydarzeń w tym tygodniu. Ustaw dostępność, żeby inni mogli Cię znaleźć.”, under an illustration (D-098),
  - the counter comes from `Query.freeTogether`: players the viewer can see in search (own clubs, friends, followed; not blocked, not paused), free for at least 60 minutes of that time after their own games. Only the number is returned,
  - more tiles come with their features: „Gracze z wolnym czasem”, „Oceń grę”, „Zaproszenia do znajomych”, „Dawno nie graliście”.
- **Reason:** „Terminarz” with bars and week arrows showed availability well but did not say what needs attention now; the bars needed a legend, and empty days took as much room as busy ones. A continuous list reads like a feed of the coming days, and the free-time hint turns availability into a reason to invite someone.
- **Rejected options:** a large „Najbliższa gra” card with shortcut rows (variant B: repeats the game that the timeline shows anyway); a row of small chips above the timeline (variant C: too little room for two kinds of invitations); keeping the day bars.

## D-084 · Bottom navigation: five items, „Szukaj” in the middle, „Ty” menu

- **Date:** 2026-11-03
- **Status:** accepted; replaces the bottom bar of D-067/D-078 (three items and a separate search button) and the avatar button at the top of phone and tablet screens
- **Decision:**
  - on phones and tablets one floating bar holds five items: „Terminarz”, „Zaproszenia”, „Szukaj”, „Wiadomości”, „Ty”; new-item dots on „Terminarz” (D-079), „Zaproszenia” (D-078) and „Wiadomości” (D-081),
  - „Szukaj” is a round `primary` button in the middle, slightly larger than the bar and centred on it, ringed in the bar's colour, without a text label (screen readers: „Szukam gracza”),
  - „Ty” shows the player's avatar and opens a menu above it: the player's name and email, „Dostępność”, the theme switch and „Wyloguj się”. „Ty” is highlighted on „Dostępność”. „Mój profil” and „Znajomi” join the menu when their screens exist,
  - the avatar button at the top of the screen goes; onboarding keeps it, since it has no bottom bar. The desktop sidebar stays as it is.
- **Reason:** „Wiadomości” needed a place on phones, and the separate search button plus the top avatar split navigation across three spots. Five items is the most a bottom bar should hold (Apple HIG, Material 3); availability is set rarely, so it moves into „Ty”, while invitations and messages need a reaction and keep their own items.
- **Rejected options:** a „Więcej” item that opens a separate screen (hidden items are found less often); „Dostępność” in the bar and „Zaproszenia” in „Ty” (the invitation dot would be hidden); a bottom sheet for „Ty” (variant A on the canvas); the search button raised above the bar.

## D-083 · Messages blur under the composer

- **Date:** 2026-11-03
- **Status:** accepted; an exception to the transparent containers of D-060 for the conversation only
- **Decision:** in a conversation, messages blur and fade out gradually just above the composer: three stacked blur layers of growing strength (each fading in smoothly) cover the bottom 128 px and reach past the conversation column, so no edge shows; the messages themselves fade to transparent between 160 and 80 px from the bottom (`mask-fade-composer`), so nothing shows under the field or the send button. The composer is opaque, also when disabled by the limit (the field keeps `card`, the button turns `secondary` with a muted icon instead of becoming translucent).
- **Reason:** the translucent disabled composer let messages show through, and the send button has the same colour as the viewer's messages, so they merged while scrolling.
- **Rejected options:** an opaque bar behind the composer (cuts the still background of D-060); one blur layer (a visible edge, and a blurred message of the send button's colour still merged with it); keeping the composer translucent when disabled.

## D-082 · Lighter surfaces in the dark theme

- **Date:** 2026-11-03
- **Status:** accepted; complements D-015
- **Decision:** the dark theme keeps its background (`background` #1C1614 and the gradient) and lifts the surfaces on it: `card`, `nav`, `popover` #332A2C; `secondary`, `selected`, `muted`, `accent`, `neutral-subtle` #3E3434; `border`, `availability-track` #473A3C; `neutral-border` #554845; `timeline-axis` #56474A. Text, `primary` and status colours stay.
- **Reason:** cards, day bars and message bubbles blended with the background. Lifting only the surfaces makes them stand out more than lifting the background would, and the theme stays as dark as before.
- **Rejected options:** a lighter background with surfaces lifted by the same amount (two variants, compared on the canvas page „Ciemny motyw”): the difference between background and surfaces stayed the same and the theme drifted towards grey.

## D-081 · Conversations: limits, storage, retention, invitation entries

- **Date:** 2026-10-28
- **Status:** accepted; settles the open points of D-074 and changes how invitations show in a conversation; MSG-04 (block and report from a conversation) comes later
- **Decision:**
  - a message is plain text of at most 1000 characters (zod and a CHECK in SQL, column `text`); no editing or deleting of messages,
  - limits: at most 10 messages to a player who has not replied yet (some write a sentence or two per message), unless they are friends or have an accepted game together (`WAITING_FOR_REPLY`); at most 20 new conversations a day, 30 messages a minute and 300 an hour per player (`RATE_LIMITED`). A first message from a stranger goes to the ordinary list — no separate requests box,
  - besides players of the viewer's clubs, friends and followed players (D-074), a player can write to anyone they have a game invitation with, in either direction, since that invitation already shows in their conversation,
  - a conversation is a pair of players: one row with `playerLowId` < `playerHighId` (CHECK) and a unique pair, each side with its own `lastReadAt`; which side is the viewer is decided in one place in the service,
  - a message is read when its conversation is opened: opening sets the viewer's `lastReadAt`; the other party's newer messages are unread; „Wiadomości” and the conversation list show unread ones,
  - an invitation between the two shows in their conversation as an entry at the moment it was sent (who, slot, club) with its current status and no actions: „Czeka na odpowiedź” (warning), „Przyjęte” (success; „Rozegrane”, neutral, once the slot has ended), „Odrzucone” (error, only the invitee's own decline), „Nieaktualne” (declined because the invitee took another game), „Skład już pełny”, „Zmieniony termin”, „Odwołane” (also after a block or a closed account, D-046) and „Wygasło” (all neutral). Only a pending entry links to „Zaproszenia”, which lists pending invitations only. Invitations have no conversation id: the pair links them,
  - message bodies are kept while the conversation is in use: a conversation without a new message for 12 months is deleted with its messages by the daily retention job (pg-boss). A report keeps its own copy (D-048),
  - a deleted account: the other party keeps the conversation, sees „Usunięte konto” and „Wiadomość usunięta” instead of that player's messages (deleted at once, D-019, D-048); nobody can write in it,
  - the conversation loads the 20 newest messages and 20 older ones each time the player scrolls to the top (cursor on `createdAt`, `id`); an open conversation asks every 5 s only for newer messages; the web renders the list with `@tanstack/react-virtual`, the mobile app with a native inverted list,
  - messages are left-aligned for the other player and right-aligned for the viewer,
  - „Napisz” is in the player profile and as an icon on invitation cards (mockups FP5, FP7); „Wiadomości” is a navigation item (on phones and tablets since D-084); no push yet — the unread mark and refreshing instead.
- **Reason:** 1000 characters is several paragraphs, enough for arranging games, and keeps a page of messages small. The limits stop automated spam and pestering without a requests box. One row per pair lets the database guarantee one conversation per pair, which D-074 requires, without duplicated keys; there are no group conversations. 12 months of inactivity keeps history while it is used and limits storage (GDPR).
- **Rejected options:** a separate box for messages from strangers; a participants table (better for groups, but the unique pair needs an extra key); invitation cards with actions in the conversation (answers stay on „Zaproszenia” and in Terminarz); entries without a status (an old invitation looked still open, changed 2026-11-03); deleting messages 90 days after the last slot (D-048, written for the invitation thread); loading the whole conversation at once.

## D-080 · Background jobs in the API process; invitations expire when slots can start

- **Date:** 2026-10-27
- **Status:** accepted; details SYS-01
- **Decision:**
  - background jobs run with pg-boss inside the API process (one Railway service); pg-boss keeps its tables in its own `pgboss` schema of the same database, creates and migrates them itself on start, and uses at most 2 connections. Jobs start in `server.ts`, not in `buildApp`, so tests start them only when they test them,
  - SYS-01 runs on cron `0,30 6-23 * * *` in Europe/Warsaw: slots start only on the 30-minute step between 6:00 and 23:00 (`WINDOW_STEP_MINUTES`, `DAY_FIRST_MINUTE`, `DAY_LAST_MINUTE`), so 36 runs a day expire every invitation right when its slot starts and nothing runs at night. The cron is built from those constants; changing them changes the schedule. A run missed during a deploy is sent once afterwards,
  - one `UPDATE` sets every `pending` invitation whose slot has started to `expired` with `closedAt`; nobody is notified,
  - the queries that skip pending invitations whose slot has started (lists, „Nowe”, limits, duplicates, the pending mark in the slot search) keep that filter: between a slot start and the next run an invitation can still be `pending`.
- **Reason:** pg-boss was already chosen for background jobs (`tech-stack.md`) and SYS-02, SYS-03, notifications and retention need it; running every minute or through the night would do nothing extra. The worker polls the queue every 30 s instead of 2 s, since nothing in it is urgent.
- **Rejected options:** `setInterval` in the API (no protection against two instances, to be replaced at SYS-02); a run every minute; a separate worker service (a second Railway service for one query); expiring lazily only in queries (statuses in the database would stay wrong).

## D-079 · Cancelling a game or invitation, „Mam komplet” in Terminarz, a message instead of stickers

- **Date:** 2026-10-27
- **Status:** accepted; details GAME-06 and GAME-07, supersedes D-050
- **Decision:**
  - the inviter withdraws a pending invitation („Odwołaj” on „Wysłane”); either party cancels an arranged game until the slot starts („Odwołaj” on the game card in „Terminarz”). One sheet, „Odwołać grę?” or „Odwołać zaproszenie?”, with an optional message for the other party, at most 200 characters, plain text; a toast afterwards,
  - no cancellation stickers: the fixed list felt childish. The message is a free text field on the invitation (`cancellationMessage`); when conversations exist (D-074) it may move there,
  - what the other party cancelled stays in their „Terminarz”, greyed, until the slot starts: „Odwołane” with the message, or „Skład już pełny” ("The team is already complete") after „Mam komplet”,
  - „Nowe” covers every change the other party made: a new invitation for the invitee, an accepted game for the inviter, a cancellation for the other party. Each such change clears `seenAt`, and the party to notify follows from the status and reason. Accepted games and cancellations put a dot at „Terminarz” until seen; new invitations keep the dot at „Zaproszenia” (D-078). Declines and other closures notify nobody yet,
  - under the inviter's arranged game a panel says how many of their invitations for the same club and identical slot still wait for an answer, with „Mam komplet — odwołaj pozostałe” ("Team complete — cancel the rest") and a link to „Wysłane”; the action is a tap, without confirmation, because the panel says what it does. It is never automatic: only the inviter knows how many players are missing (D-022),
  - push notifications for these changes come later.
- **Reason:** a game cancelled without a word looks like a no-show; a short message says why without a fixed list. The panel puts „Mam komplet” where the inviter sees the accepted game, and „Nowe” on the same cards tells each party what changed since the last visit.
- **Rejected options:** the six-sticker list (too childish); cancelling the remaining invitations automatically after the first acceptance; a confirmation before „Mam komplet”; a pending invitation disappearing silently when withdrawn; a separate column for each party's „seen”.

## D-078 · Answering invitations: in Terminarz and on „Zaproszenia”, „Nowe” until seen

- **Date:** 2026-10-27
- **Status:** accepted; details GAME-04, GAME-05 and GAME-09; „Nowe” extended to accepted and cancelled games by D-079
- **Decision:**
  - a received invitation is answered on its card: „Odrzuć” and „Przyjmij”, one tap each, no confirmation, a toast afterwards; the card shows the inviter (avatar and name open the profile), the day and hours, the club. The same card will appear in the conversation (D-074, with „Napisz”) and in notifications,
  - „Terminarz” shows, under each day's bar, arranged games of both players and the invitations the player has to answer; invitations the player sent are not shown there. A „Zaproszenia” row above the week says how many wait for an answer and leads to the invitations screen; it is hidden when none wait,
  - a new screen „Zaproszenia” with two tabs: „Otrzymane” (received, with the answers) and „Wysłane” (sent, „Czeka na odpowiedź”); pending invitations only — closed ones need no action and games go to the game history (GAME-11). An empty tab says „Brak” and one sentence,
  - „Zaproszenia” is a navigation item (sidebar and bottom bar, between „Terminarz” and „Dostępność”); the placeholder „Profil” item leaves the bottom bar until the own profile exists,
  - a received invitation the player has not seen yet carries „Nowe”, and the navigation item shows a warning dot while any exists; an invitation counts as seen once its card has been shown in „Terminarz” or on „Otrzymane” (stored as `seenAt`). „Nowe” stays on screen for the rest of that visit,
  - accepting runs in one transaction and declines the invitee's other pending invitations for an overlapping slot as `slotTaken` (D-027); the invitee's clash with another arranged game is `SLOT_TAKEN`.
- **Reason:** answering where the invitation is seen keeps it to one tap; one list of pending invitations in both directions answers „what is waiting for whom” without a conversation. „Nowe” and the dot tell what has arrived since the last visit until notifications exist.
- **Rejected options:** a separate invitation details screen (the conversation will take that role); a confirmation before declining (including only under 2 h before the slot); counters on the tabs and in the menu; sent invitations in Terminarz; closed invitations on the „Zaproszenia” screen.

## D-077 · Toasts and one handler for unexpected failures

- **Date:** 2026-10-23
- **Status:** accepted
- **Decision:**
  - a `Toast` (design system, tinted status variant chosen 2026-10-23) confirms an action after which the screen barely changes („Zaproszenie wysłane”) and reports failures no screen explains; it disappears after 5 s (success) or 8 s (error), sits above the floating navigation on phones and tablets and bottom right on desktop,
  - errors the player has to fix stay next to the form: field validation and every error with a code the API defines (e.g. `DUPLICATE_INVITATION`, `REINVITE_NOT_ALLOWED`) and too many attempts (429),
  - everything else — no internet, the server unreachable, a server error, an unexpected error — is shown by one handler in the query client as a toast: for every failed action, and for a query only when refreshing data already on screen fails (a first load that fails is shown by the error page or in place of the list),
  - an action started offline fails at once with „Brak internetu” instead of waiting to be resent later (`networkMode: "always"` for mutations).
- **Reason:** generic „Sprawdź połączenie” messages were repeated on every form and stayed on screen; an inline success message pushed the profile layout. A toast keeps unexpected failures in one place while the messages a player acts on stay where the mistake is.
- **Rejected options:** toasts for validation and business errors (they disappear before being read and are far from the field); a white toast (blended with the cards); an inverted dark toast and a solid status colour (compared on the canvas, variant B chosen); letting actions wait offline and resend silently.

## D-076 · Sending a game invitation: local slot, limits, pending mark

- **Date:** 2026-10-21
- **Status:** accepted; details GAME-03 and D-075, changes the original `sendInvitation` contract
- **Decision:**
  - `sendInvitation` takes the invitee, a club and a slot in local time (`date`, `start`, `end`) with the one-off window rules (D-068): 6:00–24:00 in 30-minute steps, at least an hour, not started yet (`SLOT_IN_PAST`). The club is any active club. The optional first message is gone: talking happens in the conversation (D-074),
  - a player sends at most 30 invitations an hour (`RATE_LIMITED`) and has at most 3 pending invitations to the same player at a time (`TOO_MANY_PENDING_INVITATIONS`); both are counted from the invitations table, so they survive a deploy,
  - the rules of D-034 stay: one pending invitation per overlapping slot (`DUPLICATE_INVITATION`) and none after a decline for an overlapping slot (`REINVITE_NOT_ALLOWED`); a block gives `BLOCKED` to the blocker and `NOT_FOUND` to the blocked player (D-046),
  - the slot search marks each player the viewer already invited for an overlapping slot (that day for a whole-day search), shown as the „pending” clock icon on the card,
  - until push notifications exist the invitee learns about an invitation only in the app (GAME-04 and the „Terminarz” come next).
- **Reason:** local times match the search and availability (D-071) and need no conversion on the client. Inviting is an action towards another person, so it needs a limit from the start; three pending invitations are plenty for arranging games and stop flooding one person with slots.
- **Rejected options:** UTC instants in the input (the original contract); a separate rate-limit store (the invitations table already has the data); no per-invitee limit (one person could get an invitation for every evening).

## D-075 · Player actions live in the profile; „Zaproś” stays as a shortcut in the slot search

- **Date:** 2026-10-21
- **Status:** accepted; details GAME-03, MSG-01 and PRO-03
- **Decision:**
  - tapping a player card in either search opens the player's profile (PRO-03); the card shows a `chevron-right` in its top right corner,
  - the profile holds every action towards the player: invite to a game, write a message, follow, add as a friend,
  - in „Na konkretny termin” the card keeps a „Zaproś” button as a shortcut, the same `secondary` button on every card; after sending it becomes a „pending” clock icon with the tooltip „Zaproszenie oczekuje na akceptację” (opened by tap, hover and focus, D-041),
  - in „Do regularnej gry” the card has no buttons,
  - the invitation panel asks for a specific slot every time: the day of the search is preselected, the hours are empty and may lie outside the player's free time (D-034); the club is chosen from a dropdown of the viewer's clubs whose last option „Inny klub…” opens the list of all active clubs (pills of `FilterChips` looked like plain text and were dropped, 2026-10-22).
- **Reason:** one place for all actions keeps the cards simple and shows the full profile before inviting a stranger. The slot search is for the last minute and often ends with several invitations (D-022), so the shortcut on the card saves going in and out of profiles.
- **Rejected options:** invitation and message buttons on every card (cluttered cards, two places for the same actions); actions only in the profile, also in the slot search (too many taps when inviting several players); a `primary` „Zaproś” on the first card only (singled out a player for no reason); a „Czeka” badge on the card.

## D-074 · Conversations between players („Wiadomości”)

- **Date:** 2026-10-21
- **Status:** accepted; brings chat into v1 (it was out of scope in `product-scope.md`) and supersedes the invitation thread of D-021; open points settled and invitation cards changed to plain entries by D-081
- **Decision:**
  - two players have at most one conversation („rozmowa”), one to one; it starts with the first message or the first game invitation between them,
  - a player can write first to anyone they can see in the searches: players of their clubs, friends and followed players (D-071, D-073); the other party can always reply. Never across a block: after a block nobody can write in the conversation,
  - game invitations between the two appear in the conversation as cards with their status and actions; the conversation replaces the invitation thread and does not become read-only after the slot,
  - a new navigation item „Wiadomości” ("Messages") lists the player's conversations, newest activity first, with unread ones marked and an unread mark on the item,
  - text only, no group conversations and no attachments,
  - delivery as planned for the thread: push for a new message (grouped, D-047), polling every few seconds on an open conversation, refetch on return to the app; no WebSockets,
  - reporting from a conversation sends its content with the report (SEC-02); messages count towards the mutation rate limits (SR-API-04).
- **Reason:** looking for a regular partner (GAME-02) needs a way to talk before there is a slot to invite to. One conversation per pair keeps invitations and talk with the same person in one place, so the list in „Wiadomości” stays simple.
- **Rejected options:** chat only with friends (a stranger from the club could not be asked about playing regularly); a conversation opened only by an invitation or a friendship (no first message „from scratch”); separate invitation threads and chats (two places to talk to the same person); group conversations; WebSockets in v1.
- **To clarify:** a limit on messages to someone who has not replied yet (protection against spam and harassment); message length limit; how long message bodies are kept, since the 90 days after the last slot of D-048 no longer fit an open conversation; screens and copy (mockups after GAME-03).

## D-073 · Club players list (GAME-02): recurring windows, no paging

- **Date:** 2026-10-21
- **Status:** accepted; settles the open points of D-025 and details GAME-02 of D-070
- **Decision:**
  - „Do regularnej gry” is its own page (`/search/club-players`) with the GAME-01 filters except „Termin”: clubs, level, side, „Tylko znajomi i obserwowani”; no weekday filter,
  - `clubPlayers` takes `clubIds` with the rules of D-071: all of the viewer's clubs by default, only their own; with no club chosen friends and followed players from any club are added, with chosen clubs only players of those clubs,
  - each player comes with their public profile, clubs and recurring windows; one-off windows are not shown (D-070). Paused players stay on the list with their windows (D-026),
  - order: players with recurring windows first (friends, followed players, the rest, each by name), then players without recurring windows, shown as „Bez stałych terminów” ("No regular times"),
  - no paging: the whole list comes at once, so the client can filter and count like in GAME-01,
  - the API batches `Player` fields (clubs, relationship, following) per request with `dataloader`, and the viewer's friends, follows and blocks are read once per request and shared by the search and the loaders; a list of 60 players went from about 190 queries to 14.
- **Reason:** v1 expects at most about 1000 players in total, and a viewer rarely has clubs in several cities, so a list without paging stays small. One query per field instead of one per player keeps list responses fast on the hosted database, where every query pays network latency.
- **Rejected options:** paging with filters in the API (needs a query per filter change and separate counts); a hard cap on the list (silently cuts it); a weekday filter (not needed at this size); hiding players without recurring windows (GAME-02 is also for discovering players); preloading `Player` fields in each service (every future list would have to repeat it).

## D-072 · Flat desktop sidebar

- **Date:** 2026-10-20
- **Status:** accepted; changes the floating desktop sidebar
- **Decision:** on desktop the sidebar is a flat column on the left edge, full height, `nav` background with a `border` line on the right, no rounding or shadow; the active item has the `secondary` background, as in the phone tab bar. Phones and tablets keep the floating tab bar.
- **Reason:** the „Szukam gracza” mockups (FP3) drew it flat; a floating card next to floating content cards competed with them. The active item on `selected` looked the same as hover.
- **Rejected options:** the floating sidebar card with `shadow-float`.

## D-071 · Available players search: local slot, several clubs, filters on the client

- **Date:** 2026-10-15
- **Status:** accepted; details GAME-01 and D-070, clarifies D-001; the „Cały dzień” switch replaced by D-095
- **Decision:**
  - `availablePlayers` takes a day and local hours (`date`, `start`, `end`), with the same rules as a one-off window (D-068), instead of UTC instants; a slot of today must not have started (`SLOT_IN_PAST`),
  - it takes `clubIds` instead of one club: all of the viewer's clubs by default, only their own; the club of a game invitation is chosen when inviting (GAME-03). In the filters no club is ticked by default; ticking clubs narrows the search, and unticking the last one returns to all clubs,
  - a player matches when their recurring and one-off windows of that day together cover the whole slot; without chosen clubs, friends and followed players match from any club; with chosen clubs only players of those clubs match, friends included,
  - left out: the viewer, blocks in both directions, players not onboarded, suspended or deleted, paused through that day (D-026), players with an accepted invitation overlapping the slot as invitee or inviter (D-016), and players who declined the viewer for an overlapping slot (D-034),
  - the result gives each player's free interval that day containing the slot, for the bar on the card; order: friends, followed players, the rest, each by name,
  - „Cały dzień" ("Whole day", a switch under the calendar) searches without hours: everyone free at any time that day matches, the result gives all their free intervals that day minus arranged games (and, for today, time already past); the re-invite rule of D-034 needs a slot, so it does not apply,
  - level, side and „Tylko znajomi i obserwowani" are filtered on the client, which also counts the results per option; the filter „Lewa" / „Prawa" includes players who play both sides.
- **Reason:** local times match how availability is stored and avoid converting back and forth; one result list per slot is small, so one query and client-side filters give counts for free. Courts are booked outside the app (D-005, D-036), so the club does not need to be fixed before searching.
- **Rejected options:** a single `clubId` with UTC `slotStart`/`slotEnd` (the original contract); filtering level and side in the API (needs a query per filter change and separate counts).

## D-070 · „Szukam gracza" start screen: two ways in, „Gracze w klubie" merged

- **Date:** 2026-10-15
- **Status:** accepted; changes the separate screen of D-025, details GAME-01 and GAME-02
- **Decision:**
  - „Szukam gracza" ("Find a player") opens a start screen with two cards: „Na konkretny termin" ("For a specific time", GAME-01) and „Do regularnej gry" ("For regular play", GAME-02), plus „Zaproś do aplikacji" ("Invite to the app", REF-01) opening a dialog with the link, without leaving the screen,
  - GAME-02 is no longer a separate „Gracze w klubie" screen or navigation item; it is the „Do regularnej gry" way into the same search,
  - both ways share one result list and the same filters: term, clubs, level, side, „Tylko znajomi i obserwowani" ("Friends and followed only"); on phones and tablets the filters open in a bottom sheet with „Pokaż wyniki (n)", on desktop they sit in a left column and apply at once; applied filters show above the list as removable chips (the design system's `Chip`),
  - each card may show a small chart: „Na konkretny termin" the other players' windows per day in the next 7 days (every occurrence counts, so a recurring „wt, cz" window counts twice), shown from 20 windows; „Do regularnej gry" the level distribution, shown from 20 players across all my clubs. Below a threshold the card shows neither the chart nor a count,
  - recurring windows in „Do regularnej gry" are visible only to players sharing a club, friends and followers, never across a block; one-off windows are not shown there.
- **Reason:** one place to look for a player whatever the need; a small club should not look empty, so thresholds hide charts and counts until there is enough data. Filters follow published guidance (Baymard: multi-select filters, applied filters overview, apply button on mobile; NN/g: empty states with direct pathways).
- **Rejected options:** a mode switch „Na jedną grę / Na stałe" (read oddly); showing all club players as the default result list; sections „Znajomi / Obserwujesz / Z klubu" in the list (icons on the card instead); a dense two-column desktop grid.

## D-069 · „Terminarz" instead of „Twój tydzień", with week navigation

- **Date:** 2026-10-09
- **Status:** superseded by D-085; renamed the GAME-09 screen of D-055
- **Decision:**
  - the start screen for signed-in players is „Terminarz" ("Schedule"); the navigation item „Tydzień" becomes „Terminarz",
  - it shows one calendar week, Monday to Sunday, with arrows to the next and previous week and the range („5–11 października", "ten tydzień"). It goes back no further than the current week and at most 8 weeks ahead,
  - every day has one bar for 6:00–24:00 with a legend shown once: „Możesz grać" ("You can play": recurring and one-off windows), „Umówiona gra" ("Arranged game"), „Zaproszenie" ("Invitation", outlined). Cards for games and invitations sit under the bar. A day with nothing on it is an empty bar, without text; past days of the current week are dimmed,
  - the desktop layout drops the separate „Twoja dostępność" card, which repeated the bars; a „Zmień terminy" ("Change times") link leads to availability.
- **Reason:** „Nic zaplanowanego" repeated on every empty day read badly, „Masz wolne 18–21" suggested the other days were taken, and the screen could not show the following weeks. „Terminarz" matches the word „termin" used for availability (D-068) and does not suggest booking courts.
- **Rejected options:** „Kalendarz" (reads like a calendar or booking app); „Twój tydzień" with arrows (odd for a week three weeks ahead); collapsing empty days into one thin row or one „pn–śr" line (breaks the regular rhythm of the week).

## D-068 · Availability terms: groups of days, merging, limits

- **Date:** 2026-10-09
- **Status:** accepted; details AVL-03 and AVL-04 (D-013, D-036)
- **Decision:**
  - the UI calls availability windows „terminy" ("times"): „Dodaj termin", „Zmień termin", „Usuń termin"; „okno" stays in code and technical docs,
  - the availability screen („Kiedy możesz pograć?") lists recurring windows grouped by identical hours („Wtorki i czwartki · 18:00–21:00") and one-off windows from today on. One „Dodaj termin" dialog switches between „Co tydzień" (days + hours) and „Jednorazowo" (date + hours),
  - the API stores one recurring window per weekday; saving a group writes the same hours to several weekdays at once and, when editing, replaces the group's windows in the same transaction,
  - windows on the same day that overlap or touch are merged into one (18–20 + 19–21 → 18–21),
  - times between 6:00 and 24:00 in 30-minute steps, at least 60 minutes long; a one-off window is today or later, at most a year ahead,
  - first-time quick start: „Wieczory w tygodniu" (Mon–Fri 18:00–22:00) and „Weekendowe przedpołudnia" (Sat–Sun 9:00–13:00), saved as one group each,
  - availability changes need a completed onboarding (`ONBOARDING_REQUIRED`).
- **Reason:** a per-day list with a „+" on every day was slow to fill and hard to scan; most players repeat the same evening on several days. Merging spares the player an error for an overlap that means the same thing. Shorter windows than an hour cannot fit a game.
- **Rejected options:** a grid of hours with draggable bars (hard to tap precisely on a phone, poor for screen readers); rejecting overlapping windows with an error; groups stored as their own entity (more schema for what the UI can derive from identical hours); a free choice of minutes.

## D-067 · Background gradient with one colour at both edges

- **Date:** 2026-10-09
- **Status:** accepted; supersedes the gradient direction of D-055 and the bar tinting of D-060; confirmed on an iPhone on 2026-10-09 (both bars see-through and in the same shade)
- **Decision:** the screen background runs edge colour → lighter centre (about 45% of the height) → edge colour: light `#E6D9CA` → `#F7F2EA` → `#E6D9CA`, dark `#2A1A1F` → `#1C1614` → `#2A1A1F` (tokens `bg-gradient-edge`, `bg-gradient-center`). `html` takes the edge colour. Nothing is fixed to the screen edges to tint Safari's bars, and floating elements keep a gap from the bottom edge.
- **Reason:** iOS 26 Safari hit-tests a point 8px inside each screen edge. A `position: fixed`/`sticky` element with a plain `background-color` there turns that bar solid in its colour; otherwise Safari fills the strip behind the bar with the `html` background colour and keeps it see-through. One `html` colour cannot match both ends of a top-to-bottom gradient, so one bar always showed a seam. With equal edges both bars blend in. Checked on 2026-10-08: the D-060 strips were never hit (4px/3px tall, `pointer-events: none`, negative z-index); a 12px strip at the bottom edge was hit but made the bar opaque.
- **Rejected options:** a fixed strip per edge (opaque bar); the top-to-bottom gradient with `html` in its top or bottom colour (seam at the other bar); a radial gradient (on a phone hardly different from the chosen one); bands at the edges that fall back to the middle colour (a visible lightening at the bottom). Compared in „Pogramy — widoki”, page „Tło”.

## D-066 · No gender on the profile in v1

- **Date:** 2026-10-05
- **Status:** accepted; to be revisited when players ask for it
- **Decision:** the profile has no gender field and the available players list has no gender filter. Players see names (and photos, once they exist) and choose whom to invite themselves.
- **Reason:** with few players per club every filter mostly produces empty lists (as with swipe, D-025). A "show women" filter in an app where anyone can invite a stranger invites harassment. Collecting the data without a use breaks data minimisation. Leaving it out fits the relaxed, inclusive tone of the app.
- **Rejected options:** an optional gender field with a filter on the available players list; collecting gender only for gendered Polish UI copy (neutral phrasing works).
- **Revisit:** when clubs have enough players for long lists, or when players (especially women) ask for it. Then consider a visibility setting the player controls (e.g. „pokazuj mnie tylko kobietom”, "show me to women only") rather than a filter for the searcher.

## D-065 · Declared level, playing since, tournament experience

- **Date:** 2026-10-05
- **Status:** accepted; supersedes D-039, refines D-004; tournament experience superseded by D-093
- **Decision:**
  - a player declares their level on a five-band scale known from americano and mexicano sign-ups: `D`, `C3_C2`, `C1_B3`, `B2_B1`, `A` (lowest to highest). In onboarding each band is a card with a short title and descriptions of what the player does on court and where they play (events, leagues, PZP tournaments); the player picks the card that fits best, and is told to pick the lower one when unsure. The level changes only when the player edits it (PRO-02),
  - „Zgodność poziomu” ("Level match") after a game refers to this declared level,
  - instead of an experience range the player gives the month and year they started playing (`playingSince`, stored as the first day of that month); the profile shows it as „gra od 03.2023” ("plays since 03.2023"),
  - tournament experience has three answers: never, a few times, regularly (`NEVER`, `A_FEW_TIMES`, `REGULARLY`). It stays separate from the level: a player can be B2/B1 without ever playing a tournament.
- **Reason:** „poziom zgodny z deklarowanym” needed something declared; side, experience and a yes/no on tournaments said too little. Bands players already know from events need no explaining. A start date does not go stale like a range picked once, and has no overlapping boundaries.
- **Rejected options:** a computed rating that changes with results (D-004); a questionnaire that scores the level behind the scenes (opaque, and the pattern of a competing app); a finer scale such as A1…C3 + D (self-assessment cannot tell neighbouring steps apart); experience ranges (D-039: overlapping and stale); dropping the tournament question (the level descriptions only help pick a band, they do not say whether the player plays tournaments).

## D-064 · Onboarding rules: once, at most 10 active clubs

- **Date:** 2026-09-28
- **Status:** accepted; refines D-024
- **Decision:** `completeOnboarding` saves the profile basics and clubs in one transaction and works once; a second call fails with `INVALID_STATE` (later changes: `updateProfile`, `setMyClubs`). A player declares 1–10 clubs, each active and listed once; an unknown or inactive club fails with `VALIDATION_FAILED` on `clubIds`. The name from sign-up is prefilled and can be changed.
- **Reason:** one clear entry point keeps the "onboarding completed" state simple; a limit on clubs bounds the input (SR-API-07) while staying far above what one player needs.
- **Rejected options:** onboarding as a repeatable "save profile" (two ways to edit the same data); no limit on clubs.

## D-063 · Tablets get the phone layout, widened

- **Date:** 2026-09-28
- **Status:** accepted; refines the breakpoints of D-041
- **Decision:** on tablets (Tailwind `md:`, 768–1023 px) the web app uses the phone layout and interactions (tap, bottom sheets, account menu under the avatar), with content in a centred column of limited width instead of stretching across the screen. The desktop layout (sidebar, two columns) starts at `lg:` (1024 px). Every new screen is checked at phone, tablet and desktop widths.
- **Reason:** tablets are used by touch like phones, and the mobile app will reuse the phone screens (D-041); a separate tablet layout would be a third design to maintain alone.
- **Rejected options:** tablet as a narrow desktop (sidebar collapsed to icons; mouse-oriented layout on a touch screen); phone layout stretched to full width (today's state; forms and cards look broken on tablets).

## D-062 · Theme switch next to sign-out; a neutral avatar instead of initials

- **Date:** 2026-09-28
- **Status:** accepted; refines where D-059 puts the theme switch
- **Decision:** on desktop (≥1024 px) the theme switch is a labelled item at the bottom of the sidebar, under the avatar and name, next to „Wyloguj się" ("Sign out"); on phones it is an item in the avatar menu, above „Wyloguj się”. The screen header no longer has a theme button. The player's avatar is a neutral silhouette until profile photos exist.
- **Reason:** the sidebar and the avatar menu already hold account-level actions, and one setting belongs in one place. A single initial (e.g. „O" for Ola) looked odd.
- **Rejected options:** the header button on desktop too (two places for one setting); a separate header button on phones (clutters the header); two-letter initials (most players give only a first name).

## D-061 · Web deploy from GitHub Actions after CI passes

- **Date:** 2026-09-28
- **Status:** accepted
- **Decision:** the web app is deployed by a `deploy-web` job in `.github/workflows/ci.yml` that runs on pushes to `main` after `check` and `migrations` pass: it builds with `VITE_API_URL=https://api.pogramy.app` and runs `wrangler deploy` with a Cloudflare API token limited to editing Workers. Automatic Workers Builds in Cloudflare are off.
- **Reason:** Workers Builds deploy on every push and cannot wait for GitHub Actions, so a red commit reached production.
- **Rejected options:** Workers Builds with its own build checks (duplicates CI); a separate deploy workflow triggered by `workflow_run` (harder to follow than one job with `needs`).

## D-060 · Screen background fixed to the viewport; content scrolls over it

- **Date:** 2026-09-28
- **Status:** accepted; refines the single background gradient of D-055; the `html` colour and the bar tinting are superseded by D-067
- **Decision:**
  - the background gradient is one layer fixed to the screen (`body::before`, `position: fixed`, `100lvh`); page containers are transparent, so cards, fields and buttons scroll over a gradient that stays still,
  - `html` takes the gradient's bottom colour, so overscroll and the area under the browser's bars continue the background,
  - two thin fixed strips at the top and bottom edges (gradient top and bottom colours) tint iOS 26 Safari's bars, which sample solid fixed elements, not gradients or `theme-color`.
- **Reason:** the mockups assume a still background under floating content; with the gradient on the scrolling container it stretched over the whole page and was barely visible, and Safari showed a flat, lighter band under its toolbar.
- **Rejected options:** `background-attachment: fixed` (ignored by iOS Safari); `theme-color` alone (not reliably honoured by Safari 26); height `100dvh` for the layer (the gradient re-stretches when Safari hides its bars).

## D-059 · Theme: light by default, switched in the app

- **Date:** 2026-09-27
- **Status:** accepted; replaces the "dark theme follows the system setting" point of D-056
- **Decision:** the web app starts in the light theme regardless of the system setting; a sun/moon button (welcome screen, auth screens, „Twój tydzień") switches to dark, and the choice is kept in the browser (`localStorage`). The generated theme puts the dark tokens under `[data-theme="dark"]`; a small `/theme.js` applies the saved choice before the first render (an inline script would break the CSP).
- **Reason:** the light palette is the primary design; players who prefer dark can still choose it.
- **Rejected options:** following `prefers-color-scheme` (dark by surprise for many phones); a three-way light/dark/system switch (more UI for little gain in v1).

## D-058 · Web auth screens: a sheet over the welcome screen; error screens for a failed session check

- **Date:** 2026-09-27
- **Status:** accepted; refines the auth screens of D-055; the disabled Google and Apple buttons removed by D-119
- **Decision:**
  - `/` shows the welcome screen when signed out and „Twój tydzień" ("Your week") when signed in,
  - on phones, sign-in, sign-up and the email-link screens open as a near full-height bottom sheet (Base UI Drawer) over the welcome screen; on desktop (≥1024 px) the welcome content is the left column and the form a card on the right,
  - every screen keeps its own URL (`/sign-in`, `/sign-up`, …), so back and refresh work; closing the sheet (button, backdrop, Esc) returns to `/`; no swipe-to-dismiss,
  - Google and Apple buttons are shown but disabled until the providers are configured,
  - a failed session check (offline, server unreachable, 5xx) shows an error screen with a retry instead of treating the player as signed out; unknown addresses show a 404 screen,
  - link lifetimes: email verification 24 hours, password reset 1 hour, magic link 5 minutes.
- **Reason:** the sheet keeps the welcome context on phones and one layout serves every auth state; URLs per screen keep email links and browser navigation simple. Treating a failed check as "signed out" would send signed-in players to the sign-in form when the network drops.
- **Rejected options:** full-page auth screens on phones (loses the welcome context); one route with the sheet state in component state (back and refresh would not work); swipe-to-dismiss (conflicts with scrolling a long form).

## D-057 · Database backups: our own encrypted dumps in Cloudflare R2

- **Date:** 2026-09-27
- **Status:** accepted; implemented before the first real users
- **Decision:**
  - a small service in the same Railway project runs `pg_dump` on a schedule (daily) over the private network, so the database stays unreachable from the internet (SR-INFRA-03),
  - each dump is encrypted with a public key (e.g. `age`) before upload; the private key is kept in the password manager, never in Railway,
  - dumps go to Cloudflare R2; an R2 lifecycle rule deletes them after 30 days, so deleted data leaves backups within that period (D-048, SR-DATA-08),
  - a restore (download, decrypt, restore into a local database) is tested once before release (SR-INFRA-04).
- **Reason:** Railway offers backups and point-in-time recovery only on the Pro plan, which costs several times the rest of the infrastructure. R2 has a free tier and no egress fees, and the Cloudflare account already exists.
- **Rejected options:** the Railway Pro plan (cost); dumps from GitHub Actions (the database would have to be reachable from outside or through a tunnel with a token in CI).
- **To check at implementation:** whether an existing Railway template for Postgres-to-S3 backups can be used (and whether it encrypts), or a small custom container is simpler.

## D-056 · Web skeleton: React Compiler through Babel, generated theme, ESLint plugins

- **Date:** 2026-09-26
- **Status:** accepted
- **Decision:**
  - React Compiler 1.0 through Babel (`reactCompilerPreset` with `@rolldown/plugin-babel`); the native Rust port for Vite 8 is experimental, so it waits,
  - `packages/tokens` holds a copy of the design system's `tokens.json`; `scripts/build.ts` generates `theme.css` (shadcn/ui variable names, Tailwind v4 `@theme`), and CI fails when the committed file is stale. Legacy tokens (`hero*`, `glass*`, `court-line`, `highlight*`) are not generated,
  - the dark theme follows the system setting (`prefers-color-scheme`, D-015); there is no in-app switch yet (superseded by D-059),
  - `cn` is created in `src/lib/utils.ts` with the token type styles as font sizes; importing `cn` directly is a lint error,
  - auth rules shared by the API and the clients (password length, email) live in `packages/validation`,
  - ESLint for the web: `@eslint-react`, `react-hooks` (includes the React Compiler rules), `react-refresh`, `jsx-a11y`, TanStack Query and Router plugins; `@vitest/eslint-plugin` for tests and `simple-import-sort` everywhere. Rules for raw HTML, `javascript:` URLs and unsafe `target="_blank"` are errors (SR-CLIENT-01, -02).
- **Reason:** the compiler is cheapest to adopt before there is code written around manual memoisation; generating the theme keeps one source of truth for web and, later, mobile; the plugins catch mistakes TypeScript cannot (hooks, stale query keys, accessibility).
- **Rejected options:** the experimental Rust React Compiler; the legacy `eslint-plugin-react` (no ESLint 10 support); `eslint-plugin-import` (slow, mostly covered by TypeScript); hand-copying token values into CSS.
- **Consequences:** `eslint-plugin-jsx-a11y` declares support only up to ESLint 9; it works with ESLint 10 today, but an ESLint update may break it — the fallback is automated accessibility checks in Playwright (`@axe-core/playwright`).

## D-055 · Visual direction: „Oś tygodnia" (Week timeline), „Wino na piasku" (Wine on sand) palette

- **Date:** 2026-09-26
- **Status:** accepted; supersedes the colours of D-015 and the lime accent of D-017
- **Decision:**
  - layout „Oś tygodnia": the start screen shows the coming days on a vertical timeline (arranged games as solid cards, pending game invitations as dashed cards, availability windows as chips, the forgotten partner reminder on the day it applies),
  - on the available players list each player has a bar with their free hours and the searched slot marked on the same scale,
  - palette „Wino na piasku": a soft sand gradient only in the screen background (`#F7F2EA` → `#F1E9DE` → `#E6D9CA`; edges and centre changed by D-067); everything else in flat colours — cards `#FFFFFF`, text `#2B1F1B`, secondary text `#6B5C55`, wine accent `#541726` (text on it `#FFFFFF`), soft accent `#EEDCDA` / `#48131F`, free-hours bars `#D4ACAB`,
  - kept from D-017: the floating pill navigation with a separate round „Szukam gracza" ("Find a player") button, pill buttons and filters, attendance as a count,
  - all colours as semantic Tailwind tokens, so the palette can be swapped or A/B-tested later without touching components.
  - the brand accent (`primary`) belongs only to primary buttons („Szukam gracza", the first „Zaproś" on a list and in a suggestion, „Przyjmij", „Zapisz dostępność"); labels, borders, icons, bars and timeline dots use neutral tokens,
  - dark theme: background gradient `#1C1614` → `#211719` → `#2A1A1F`, cards `#2A2123`, text `#F4ECE6`, secondary text `#B8A8A0`; the accent is sand `#E3CDB4` with wine text `#3E0F1C`; everything else toned down (`#342B2B` / `#D9CBC1` for soft fills, `#A8968B` for the timeline dot and the searched slot, `#6B5A55` for the dashed border of a pending invitation),
  - error and warning stay distinct from the wine accent: `error` is vermilion (`#C2451E` light, `#F08A6A` dark), always with an icon and text.
- **Reason:** green, lime and navy are the default look of padel and tennis apps, including a competitor; wine on sand stands out while staying calm and readable. The timeline builds the screen around what Pogramy is about — slots and availability.
- **Rejected options:** Riso, Tablica odjazdów, Gazeta klubowa, Metka (too loud, hard to read); flat single-colour palettes on the D-017 layout (too generic); Za szybą, Rozkład, Warstwy; the Morze o zmierzchu (petrol) palette — kept as the alternative.
- **Start screen:** „Twój tydzień" ("Your week") for now; UI copy will be refined later (renamed to „Terminarz" by D-069).
- **Font:** Hanken Grotesk (Google Fonts, OFL), weights 400–800, `expo-font` on mobile. Its digits are tabular by default, so times and counts line up without extra settings. Rejected: Figtree (rounder and more common in apps; proportional digits by default), Manrope (tied to the previous direction), Instrument Sans, Onest, the system font (different look on each platform).
- **To clarify:** the tab label; the Availability screen is still a draft; the `hero*` tokens and detail screens from the previous direction need a review. Mockups: page „Oś tygodnia — warianty kolorów" in the "Pogramy — widoki" artifact; tokens and components: the "Pogramy — design system" artifact.

## D-054 · Minimum password length: 10 characters

- **Date:** 2026-09-26
- **Status:** accepted
- **Decision:** passwords are 10–128 characters long, with no composition rules (no required digits or symbols).
- **Reason:** a reasonable length for a consumer app to arrange games; most players are expected to sign in with magic link, Google or Apple anyway. Rate limits and scrypt hashing slow down guessing.
- **Rejected options:** 15 characters as NIST SP 800-63B-4 sets for a single-factor password (too much friction for this app); 8 characters (the common minimum, but weaker).
- **Consequences:** a deliberate deviation from NIST, recorded under "Accepted risks" in `security.md`.

## D-053 · Rating request and "marked as absent" notifications cannot be turned off

- **Date:** 2026-09-26
- **Status:** accepted; complements D-052
- **Decision:** the post-game rating request (D-033) and the "marked as absent" notification with the „To pomyłka" ("That's a mistake") action (D-032) are always sent, like sign-in emails. They do not appear in notification settings.
- **Reason:** both feed the attendance loop, the core of the product. Without rating requests attendance has too little data; without the absent notification a player would not learn that they can report a mistake.
- **Rejected options:** leaving every type switchable (D-052 as first written).

## D-052 · Notification settings per type

- **Date:** 2026-09-25
- **Status:** accepted
- **Decision:** a player can turn each type of notification on or off in their profile settings (ACC-08). The settings apply to every channel (push and email fallback). Sign-in emails (magic link, email verification, password reset) are not notifications and cannot be turned off. All types are on by default.
- **Reason:** the forgotten partner reminder (D-051) is a suggestion, not an event the player must know about; the player decides which notifications they want, not us.
- **Rejected options:** a single on/off switch for all notifications (all or nothing); a setting only for the forgotten partner reminder.
- **Complemented by:** D-053 — rating requests and "marked as absent" cannot be turned off.
- **Note:** turning off "Game invitation received" means invitations show up only in the app. That is the player's choice; the app does not warn about it beyond the label of the setting.

## D-051 · Forgotten partner reminder

- **Date:** 2026-09-25
- **Status:** accepted
- **Decision:**
  - every 7 days after the slot of the last game two players played together (an accepted invitation whose slot has ended), a background job checks whether both have availability windows that overlap in the next 7 days,
  - if they do, and the players have not arranged another game in the meantime (no accepted invitation between them with a later slot), each of them gets a push: „Dawno nie graliście z <gracz>. W <dzień> <godziny> oboje macie wolne" ("You haven't played with <player> for a while. On <day> <hours> you're both free"), with a "Invite" action that opens a game invitation for that slot,
  - the check repeats every 7 days until they play together again,
  - a pair is skipped when either player has blocked the other, has paused availability, or has a suspended or deleted account,
  - the reminder can be turned off in notification settings (D-052).
- **Reason:** relationships from game history die quietly when nobody takes the first step; the reminder uses data v1 already has (game history, availability windows), so it works from the first game, with no minimum history.
- **Rejected options:** a card on the "Today" screen computed on opening (the player does not see it unless they open the app); a 4- or 6-week gap (too long for players who play weekly).
- **To clarify:** a cap when a player has many past partners — e.g. one grouped push per week instead of one per partner.

## D-050 · Sticker on a cancelled game invitation

- **Date:** 2026-09-25
- **Status:** superseded by D-079 (a free message instead of stickers)
- **Decision:** when cancelling a game invitation (GAME-06), the player can pick a light-hearted sticker from a fixed list (e.g. „Kolano" ("Knee"), „Szef" ("The boss"), „Deszcz, choć gramy pod dachem" ("Rain, even though we play indoors")) or skip it. The sticker is shown to the other party in the cancellation push and in the invitation thread. No free text. Clubs are not involved and there is no ranking of stickers.
- **Reason:** makes cancelling less awkward, so players cancel instead of simply not showing up; a fixed list needs no moderation.
- **Rejected options:** a public or per-club ranking of excuses (badges and statistics are out of scope); a custom text title (needs length limits and reports, and the thread already exists for messages).
- **To clarify:** the list of stickers — written together with the cancel screen.

## D-049 · "Cancels well in advance" on the profile

- **Date:** 2026-09-25
- **Status:** accepted; complements D-028
- **Decision:**
  - for every cancelled accepted game invitation the app knows who cancelled (`byInviter` / `byInvitee`) and how long before the slot start (`slotStart − closedAt`),
  - a cancellation at least 12 hours before the slot start counts as early,
  - the profile shows „Zwykle odwołuje z dużym wyprzedzeniem" ("Usually cancels well in advance") when the player cancelled at least 3 accepted invitations in the last 90 days and most of them were early,
  - only this positive information is shown; late cancellations are not shown and do not affect attendance (D-028 stands).
- **Reason:** gives some credit to players who cancel responsibly without adding penalties. 90 days follows D-048: cancelled invitations are deleted 90 days after their slot ends, so the value is computed from what is still stored. No new fields are needed — `respondedAt`, `reason` and `closedAt` are already stored.
- **Rejected options:** a late-cancellation counter on the profile (a penalty in disguise); a 24- or 48-hour threshold.

## D-048 · Data retention

- **Date:** 2026-09-25
- **Status:** accepted
- **Decision:** a daily background job (pg-boss) removes data that is no longer needed:
  - accepted game invitations (played games) are kept without a time limit — game history and attendance depend on them (D-031); they hold no personal data beyond player ids, club and time, and point to an anonymised player after deletion (D-019),
  - game invitations that never became a game (`declined`, `cancelled`, `expired`) are deleted 90 days after their slot ends, except those in a reschedule chain that ends in an accepted invitation (D-035) and those referenced by an open report,
  - message bodies are deleted 90 days after the slot of the chain's last invitation ends; the thread then shows that older messages were removed (replaced by D-081: a conversation without a new message for 12 months is deleted),
  - when an account is deleted, the bodies of that player's messages are deleted at once; the other party sees „Wiadomość usunięta" ("Message deleted"),
  - a report created from a thread stores a copy of the thread at the time of the report, so moderation does not depend on the messages; reports are deleted 12 months after they are resolved,
  - expired sessions and verification tokens (magic link, email verification, password reset) are deleted daily,
  - delivered notifications in the outbox (D-044) are deleted after 30 days,
  - database backups follow Railway's retention; deleted data disappears from them as backups rotate, and the privacy policy says so.
- **Reason:** GDPR storage limitation: data is kept only as long as it serves a purpose. 90 days covers disputes about attendance (GAME-13) and reports about a game; 12 months lets the admin see repeated reports against the same player. The periods are our choice, not a legal requirement; the privacy policy states them.
- **Rejected options:** keeping everything indefinitely; deleting messages as soon as the thread becomes read-only (too short for reports and disputes).
- **Resolves:** the question in D-019 about a deleted player's messages.

## D-047 · Message previews in push notifications

- **Date:** 2026-09-25
- **Status:** accepted
- **Decision:**
  - the "new message" push includes a short preview of the text (about 100 characters),
  - whether the preview shows on the lock screen is left to the phone's settings: iOS shows previews only when unlocked by default; on Android the message channel is marked private (`lockscreenVisibility: PRIVATE` in `expo-notifications`), so a locked screen shows only that there is a new message unless the user changes it.
- **Reason:** a preview is what users expect from a messaging feature, and both systems already give users per-app control. The preview passes through Expo, Apple and Google, which are listed as processors anyway (SR-DATA-04).
- **Rejected options:** no preview at all (less useful, and the system settings already cover privacy); our own in-app setting for previews (duplicates the system one).

## D-046 · The block stays hidden in the API too

- **Date:** 2026-09-25
- **Status:** accepted; complements D-020
- **Decision:**
  - the `BLOCKED` error code is returned only to the player who blocked; a blocked player trying to reach the blocker (profile, game invitation, friend request) gets `NOT_FOUND`,
  - `Invitation.reason = blocked` is shown only to the player who blocked; the other party sees `byInviter` or `byInvitee`, after whoever blocked.
- **Reason:** D-020 says the blocked player is not told. Hiding it only in the UI is not enough: the API response is visible to anyone who inspects network traffic.
- **Rejected options:** a neutral error for both players (the blocker would not understand why the action failed).

## D-045 · Authentication: Better Auth with hardened configuration

- **Date:** 2026-09-25
- **Status:** accepted
- **Decision:**
  - authentication uses Better Auth (core + `magicLink` and `expo` plugins only), mounted in the API at `/api/auth/*`; it stays outside the GraphQL contract, which assumes an existing session,
  - web: `HttpOnly` session cookie set by `api.<domain>` for the parent domain; mobile: the session in `expo-secure-store` through the Expo plugin,
  - the configuration is hardened as listed in `security.md` (SR-AUTH-01…15): magic link for existing accounts only, password sign-in only with a verified email, account linking only with verified emails, exact `trustedOrigins`, rate limits stored in the database,
  - the data model is adapted to Better Auth's tables (`Player` as its user, `AuthIdentity` as its account, new session and verification tables) while the database is still empty,
  - our own code covers what Better Auth does not: anonymisation instead of its `deleteUser` (D-019), revoking Sign in with Apple tokens on account deletion (Apple re-authentication → code exchange → `auth/revoke`), and `https://` universal links for magic links instead of custom-scheme redirects.
- **Reason:** covers all four sign-in methods (D-011), Fastify, Prisma 7 and Expo with one dependency and no extra service, and keeps players in our database. Its security record is public: about 32 advisories from 12.2024 to 08.2026, mostly in plugins we do not use; about 10 affected features we use (open redirects and origin checks, account takeover through account linking, rate limit bypasses), all fixed. The hardened configuration and attack-scenario tests (SR-PROC-02) address those classes directly. Checked in the 1.7.6 source: Better Auth does not revoke Apple tokens and stores no Apple refresh token on native sign-in; its Expo plugin passes the session in a custom-scheme URL for magic links, hence the universal link approach.
- **Consequences:** dependency updates are a security task (SR-DEP-02…04); Better Auth's schema conventions shape `Player` (e.g. `emailVerified` becomes a boolean); `security.md` becomes the checklist for a release.
- **Rejected options:** a custom implementation (weeks of work on the same classes of bugs Better Auth has already fixed, with no second pair of eyes); a hosted service such as Firebase Auth, Clerk, Auth0 or WorkOS (strongest security, but another vendor, personal data outside our infrastructure and lock-in — the right choice if authentication security had to outrank everything else); a self-hosted identity server such as Ory Kratos, Keycloak, Zitadel or SuperTokens (mature, but another service to run and configure); Auth.js (maintained by the Better Auth team since 2025 and focused on Next.js); Lucia (deprecated).

## D-044 · Notifications through an outbox table; a Go delivery worker after MVP

- **Date:** 2026-09-25
- **Status:** accepted (outbox, MVP); planned (Go worker, after MVP)
- **Decision:**
  - MVP: resolvers do not send push or email. They write a notification row to an outbox table in the same transaction as the change that causes it (e.g. accepting a game invitation). The deduplication key (event + recipient) is a unique constraint on that table.
  - MVP: a Node worker (pg-boss) reads the outbox and sends through Expo Push or Resend, including the email fallback, retries and the Expo receipt check.
  - After MVP: the delivery worker is rewritten in Go as a separate service. It shares nothing with the TypeScript code except the database: it claims rows with `SELECT … FOR UPDATE SKIP LOCKED` and reads the schema from the Prisma migrations (e.g. through sqlc). Prisma migrations stay the only source of the schema.
- **Reason:** a notification is stored only when the transaction commits, so a rollback sends nothing and a failed delivery can be retried. The table is a language-neutral contract, so the worker can move to Go without touching the API. Learning Go on an isolated service does not slow the MVP (D-007: the project is also a portfolio item).
- **Consequences:** after MVP, a second toolchain in CI and a second service on Railway (a few USD a month). pg-boss stays in the API for the other background jobs (expiry, reminders, rating requests).
- **Rejected options:** sending directly from resolvers (lost or duplicate notifications on rollback or crash); a Go worker reading pg-boss tables (internal format of a Node library); rewriting the API core in Go (loses the shared contract, types and zod rules, D-008).

## D-043 · API skeleton: resolver types in the API, internal scalar values, tsx runtime

- **Date:** 2026-09-25
- **Status:** accepted
- **Decision:**
  - codegen config lives in `packages/graphql-schema` (one config for every consumer of the contract), but the resolver types are generated into `apps/api/src/graphql/generated/` and mapped to Prisma models (`Player`, `Invitation`, …), so resolvers return database rows and resolve derived fields separately,
  - generated GraphQL code is committed (CI fails when it is stale; the pre-commit hook regenerates it); the Prisma client is not committed and is generated on install,
  - GraphQL enums are generated as string unions, which match the Prisma enums 1:1,
  - scalars inside the API: `DateTime` is a JS `Date`, `Date` is a `YYYY-MM-DD` string, `LocalTime` is minutes from midnight (0–1440, `24:00` is the end of the day), the same unit as the database,
  - the API runs TypeScript with tsx in development and production, without a build step.
- **Reason:** mapping to Prisma models in `packages/graphql-schema` would make the package depend on the API. Minutes for `LocalTime` avoid conversions between the database and the resolvers. Node's own type stripping cannot run the generated Prisma client (namespaces, `.js` imports), and a separate build adds a step with no benefit for one container.
- **Rejected options:** resolver types in `packages/graphql-schema` (as first planned in `tech-stack.md`); `graphql-scalars` (a dependency for three small scalars with project-specific rules); a tsc or bundler build for the API.

## D-042 · Monorepo tooling: plain Yarn workspaces, TypeScript 6.0

- **Date:** 2026-09-24
- **Status:** accepted
- **Decision:**
  - workspace tasks run through `yarn workspaces foreach` (no task orchestrator),
  - one ESLint flat config (typescript-eslint, type-checked rules) and one Prettier config at the root; `tsconfig.base.json` shared by all workspaces,
  - pre-commit hook: simple-git-hooks + lint-staged; CI: GitHub Actions (format check, lint, typecheck),
  - TypeScript pinned to `~6.0`: typescript-eslint does not support TypeScript 7 (native compiler) yet. Revisit when it does.
- **Reason:** with three apps and four packages a build cache saves little; fewer tools to maintain alone.
- **Rejected options:** Turborepo, Nx (extra dependency and configuration); Biome (docs already chose Prettier + ESLint; type-aware lint rules); TypeScript 7 (no typescript-eslint support).

## D-041 · Build order: web before mobile, responsive and mobile first

- **Date:** 2026-09-24
- **Status:** accepted
- **Decision:**
  - after the monorepo root, the shared GraphQL package and the API, the web app (`apps/web`) is built before the mobile app,
  - the web app is responsive and designed mobile first; it is where mobile UI questions (layouts, flows, states) get settled,
  - the mobile app (`apps/mobile`) follows and reuses the settled design and the shared packages (GraphQL operations and types, zod validation, tokens, domain logic).
- **Reason:** the author knows the web stack well, so UI problems can be solved faster there. Screen designs and flows transfer to mobile; only UI components are rewritten (shadcn/ui → RN Reusables).
- **Consequences:** push notifications arrive only with the mobile app — until then the web app relies on email (already the fallback channel). The product stays mobile first (D-009); only the build order changes.
- **Rejected options:** mobile app first.

## D-040 · "Same slot" for „Mam komplet"

- **Date:** 2026-09-24
- **Status:** accepted; to be checked in practice
- **Decision:** „Mam komplet — anuluj pozostałe" ("Team complete — cancel the rest") cancels the inviter's pending invitations with the same club and the identical start and end. Invitations for 19:00 and 19:30 are different slots.
- **Reason:** the simplest rule without a separate "search" object (D-016, D-022).
- **Rejected options:** grouping by overlapping time.

## D-039 · Experience as ranges, tournament experience as yes/no

- **Date:** 2026-09-24
- **Status:** superseded by D-065
- **Decision:** experience (how long the player has played padel) is chosen from ranges (enum). Tournament experience is yes/no — whether the player has ever taken part in tournaments.
- **Reason:** ranges are easy to show and filter; the level of tournaments is not needed to decide whether to invite someone.
- **Rejected options:** number of years; free text; tournament level.

## D-038 · Friendship as a separate entity

- **Date:** 2026-09-24
- **Status:** accepted
- **Decision:** a friendship is stored as its own `Friendship` record created when a `FriendRequest` is accepted, not as an accepted request.
- **Reason:** "my friends" queries and unfriending stay simple; it costs one table.
- **Rejected options:** treating an accepted `FriendRequest` as the friendship.

## D-037 · Blocking and account deletion cancel accepted invitations too

- **Date:** 2026-09-24
- **Status:** accepted; changes D-019 and D-020
- **Decision:**
  - blocking a player and deleting (or suspending, D-034) an account cancel both pending and accepted game invitations between the affected players,
  - the other party always gets a push that the invitation was cancelled — whether they were the inviter or the invitee. After a block the notification does not reveal the block (D-020).
- **Reason:** after a block nobody wants to meet on court, and a deleted account will not show up. The other party must know in time to find someone else.
- **Rejected options:** cancelling only pending invitations and leaving accepted ones.

## D-036 · Availability windows are shared across a player's clubs

- **Date:** 2026-09-24
- **Status:** accepted; clarifies D-001 and D-013
- **Decision:**
  - a player declares their clubs and their availability windows separately; every window applies to all of the player's clubs,
  - there is no per-club availability,
  - a player matches a search for a slot and a club when they declared that club (or are a friend or followed player) and one of their windows covers the slot,
  - a game invitation still names a club; the players agree on it between themselves, usually in the thread. The app does not book courts (D-005).
- **Reason:** simplest to build and to fill in during onboarding. Without a booking system, availability per club adds no value — players settle the venue themselves.
- **Rejected options:** windows assigned to specific clubs ("Tuesdays in Gdynia, Saturdays in Sopot").

## D-035 · Rescheduling a game invitation

- **Date:** 2026-09-24
- **Status:** accepted; complements D-034
- **Decision:**
  - the inviter can change the slot (and club) of a pending or accepted game invitation until the original slot starts,
  - in one transaction the old invitation → `cancelled` with reason `rescheduled`, and a new `pending` invitation is created with the new slot and a link to the previous one (`previousInvitationId`),
  - the new invitation must meet the same conditions as sending one (no block, slot in the future, no conflict); the re-invite ban from D-034 does not apply because the old invitation was not declined,
  - if the old invitation was accepted, the slot returns to the invitee's availability and the new one has to be accepted again,
  - thread: messages from earlier invitations in the chain are shown in the new one; new messages go to the current invitation,
  - the invitee gets a single push „Termin zmieniony” ("Time changed"), not "cancelled" followed by "new invitation",
  - an invitee who wants a different slot says so in the thread; there is no reschedule action for the invitee.
- **Reason:** agreeing on a time in the thread is a natural scenario. The solution adds no new status and no in-place editing, and it does not clash with the re-invite ban.
- **Rejected options:** cancel and manually re-invite (the invitee sees "cancelled", and if they declined first, the ban blocks the new slot); a re-invite ban limited to the identical slot (easy to work around); in-place editing with an `accepted` → `pending` transition (the most logic).

## D-034 · Game invitation state rules: suspension, invites outside availability, availability changes, re-invites

- **Date:** 2026-09-24
- **Status:** accepted
- **Decision:**
  - suspending an account works like closing it: the suspended player's pending and accepted invitations → `cancelled` (`accountClosed`), and the other party gets a push,
  - inviting from a profile for a slot outside the invitee's availability is allowed — it is a "maybe after all?" question; the invitee responds as usual,
  - removing an availability window or a club does not change pending or accepted invitations (pausing is handled by D-029),
  - after a decline (`declined`, `byInvitee`) the same inviter cannot invite the same player again for an overlapping slot — protection against harassment,
  - „Mam komplet — anuluj pozostałe” ("Team complete — cancel the rest") has its own reason `slotFilled`, so the invitee sees "Team already complete" instead of "Invitation cancelled".
- **Reason:** closes the gaps found in `state-diagrams.md` with the simplest rules and no new statuses.
- **Rejected options:** none — the proposals from `state-diagrams.md` were accepted as they were.
- **To clarify:** ~~rescheduling after agreeing in the thread vs. the re-invite ban~~ — resolved in D-035.

## D-033 · Rating request right after the slot ends

- **Date:** 2026-09-24
- **Status:** accepted
- **Decision:** the rating request (SYS-03) goes to both parties right after the slot ends, at any time of day.
- **Reason:** the earlier note "1 h after the slot, after 22:00 → 9:00" had ended up in `use-cases.md` and `state-diagrams.md` without being agreed.
- **Rejected options:** a 1-hour delay; moving night-time requests to the morning.
- **To clarify:** when the single reminder is sent before the request expires.

## D-032 · Wrongful "didn't show up": notification and „To pomyłka"

- **Date:** 2026-09-22
- **Status:** conditional — to be revisited
- **Decision:**
  - a player marked as absent gets a neutrally worded push, e.g. „Gracz X oznaczył, że nie pojawiłeś się na grze (klub, termin). Jeśli to pomyłka, daj nam znać" ("Player X marked that you didn't show up for the game (club, slot). If this is a mistake, let us know"),
  - the „To pomyłka" ("That's a mistake") button creates a report in the admin panel (the same mechanism as a player report, D-020),
  - the admin can void the no-show rating; the cancelled level rating given by the marked player is then restored (D-031).
- **Reason:** an accusation with no way to respond is frustrating and drives people away. Reusing reports needs no new logic, and at small scale manual handling is manageable.
- **Rejected options:** notification only, with no way to respond; automatically ignoring disputed ratings (everyone would dispute every no-show).

## D-031 · Asymmetric rating, aggregate only

- **Date:** 2026-09-22
- **Status:** accepted; changes D-030
- **Decision:**
  - the inviter rates the invitee: did they show up, and was their level consistent with what they declared,
  - the invitee rates only the inviter's level, not attendance,
  - if the inviter marks the invitee as absent, the level rating given by the invitee is cancelled — marked as cancelled, not deleted, so it can be restored (D-032),
  - individual ratings are never shown; the profile shows only the aggregate.
- **Reason:** the inviter organises the game and has the court — their not showing up is not a realistic scenario. An absent player could not judge the level. The aggregate does not hide a rating from the rated player (with one rater per game they know who it was), but it keeps it from being shown to others.
- **Rejected options:** fully symmetric rating (D-030); deleting the cancelled level rating.

## D-030 · Mutual rating after the slot

- **Date:** 2026-09-22
- **Status:** superseded by D-031
- **Decision:** after the slot ends, both parties rate each other with the same two questions: did the other party show up, and was their level consistent with what they declared (D-004). Both get a rating request.
- **Reason:** the inviter may also fail to show up or overstate their level; attendance should apply to every player, not only to those who accept invitations.
- **Rejected options:** rating only the invitee.
- **To clarify:** risk of retaliation ("he gave me 'didn't show up', so I'll give him the same"). Proposal: independent ratings (neither party sees the other's rating before submitting their own) and only an aggregate on the profile, without showing who rated.

## D-029 · Pausing availability vs. pending invitations: the player decides

- **Date:** 2026-09-22
- **Status:** accepted; complements D-026
- **Decision:** if a player has pending game invitations in the pause period, setting the pause shows „W tym okresie masz X oczekujących zaproszeń. Co chcesz z nimi zrobić?" ("You have X pending invitations in this period. What do you want to do with them?") with the options „Odrzuć wszystkie" ("Decline all") and „Przejdź do zaproszeń" ("Go to invitations"). Nothing is declined automatically. Accepted invitations in that period stay unchanged.
- **Reason:** pausing can be deliberate — the player does not want new invitations but may want to accept ones they already have.
- **Rejected options:** automatically declining pending invitations.

## D-028 · Cancelling an accepted invitation does not affect attendance (MVP)

- **Date:** 2026-09-22
- **Status:** accepted; to be revisited after MVP
- **Decision:**
  - either party can cancel an accepted game invitation until the slot starts,
  - cancelling returns the slot to the invitee's availability and does not affect either party's attendance score,
  - a cancelled invitation is not rated.
- **Reason:** penalties for late cancellation need time thresholds, exceptions and dispute handling — a lot of logic without data on whether it is a real problem.
- **Rejected options:** counting a late cancellation as a no-show.
- **Revisit after MVP:** if late cancellations turn out to be a problem — e.g. a separate late-cancellation counter on the profile.
- **Complemented by:** D-049 — the profile shows only the positive „Zwykle odwołuje z dużym wyprzedzeniem" ("Usually cancels well in advance"); attendance is still unaffected.

## D-027 · Accepting an invitation declines overlapping invitations

- **Date:** 2026-09-22
- **Status:** accepted; complements D-016
- **Decision:**
  - when the invitee accepts a game invitation, their other pending invitations for an overlapping slot are declined automatically, in the same transaction,
  - inviters of the declined invitations get a push; the UI shows that the player is already busy at that time, not that they refused (status `declined` with reason `slotTaken`).
- **Reason:** after acceptance the slot disappears from the invitee's availability anyway, so the other invitations can no longer succeed. Inviters learn sooner that they need to keep looking.
- **Rejected options:** keeping pending invitations and showing the conflict only on an attempt to accept; a separate status instead of a decline reason.

## D-026 · Pausing availability

- **Date:** 2026-09-22
- **Status:** accepted
- **Decision:** a player can pause their availability until a chosen date (holiday, injury) and resume earlier. Windows stay saved, but until that date the player does not appear among available players. They are still visible in „Gracze w klubie" ("Club players"). Resuming happens automatically after the date — it is a query condition, not a background job.
- **Reason:** recurring windows show a player even when they are not playing; invitations expire unanswered, and searchers lose time and trust in the list. Deleting and recreating windows is too much work.
- **Rejected options:** only deleting windows manually; a pause without an end date (easy to forget to resume).
- **To clarify:** ~~what happens to pending invitations during a pause~~ — resolved in D-029.

## D-025 · Discovering players: „Gracze w klubie"; swipe after MVP

- **Date:** 2026-09-22
- **Status:** accepted
- **Decision:**
  - a new screen „Gracze w klubie" ("Club players"): players who declared the same clubs as me, without a time filter,
  - from the list you open a profile, which offers: follow, add friend, invite to a game,
  - following serves as a lightweight way to look for a regular partner: you see them among available players when they are available,
  - swipe, regular-partner matching and other ways of browsing (outside my clubs, by name) come back when clubs have more users.
- **Reason:** the scope covered only searching for a slot, and the original need — discovering players and finding a regular partner — had disappeared from it. The list is in practice "available players" without a time window, so it is cheap. With few players, swipe runs out after a few cards, adds a third relationship ("match") next to friends and follows, and needs a matching order, i.e. an algorithm.
- **Rejected options:** swipe in v1; swipe as the way to choose whom to invite for a slot (one card at a time is too slow for last-minute searches).
- **To clarify:** ~~list order (no algorithm, e.g. last activity); filters (e.g. side)~~ — resolved in D-073.

## D-024 · Onboarding when creating a profile

- **Date:** 2026-09-22
- **Status:** accepted
- **Decision:** after sign-up the player goes through onboarding: profile basics and at least one club are required; availability is strongly suggested but can be skipped.
- **Reason:** a player with no club and no availability is invisible in lists, so the loop does not work from day one.
- **Rejected options:** completing the profile at any time, without guidance.

## D-023 · Adding friends: from a profile and from a link, also for existing accounts

- **Date:** 2026-09-22
- **Status:** accepted; complements D-014
- **Decision:**
  - the player profile has „Dodaj do znajomych" ("Add friend") and „Obserwuj" ("Follow") actions; you reach a profile from available players, „Gracze w klubie", game history and relationships,
  - the single-use invite link also works when the recipient already has an account: it opens the question „Dodać <osoba> do znajomych?" ("Add <person> as a friend?").
- **Reason:** a regular partner who signed up on their own was impossible to find. One link mechanism for new and existing accounts, with no search by name.
- **Rejected options:** searching players by name in v1.

## D-022 · Multiple game invitations for the same slot

- **Date:** 2026-09-22
- **Status:** accepted; complements D-016
- **Decision:**
  - the inviter can send many invitations for the same slot and club,
  - once one of them is accepted, the action „Mam komplet — anuluj pozostałe" ("Team complete — cancel the rest") appears; it cancels only the pending invitations for that slot.
- **Reason:** usually more than one player is missing, and when searching at the last minute nobody invites one person at a time and waits for an answer.
- **Rejected options:** one pending invitation at a time; a "looking for 1/2/3" field with automatic cancellation (brings back a "search" object, contradicting D-016).
- **To clarify:** what if more people accept than needed — the inviter cancels the extra invitations with a message.

## D-021 · Thread in a game invitation; chat with friends out of v1

- **Date:** 2026-09-22
- **Status:** superseded by D-074 (thread and chat); post-game reactions stay after MVP
- **Decision:**
  - each game invitation has a message thread between the inviter and the invitee,
  - the thread becomes read-only after the slot ends and after the invitation is declined, cancelled or expires,
  - no chat with friends and no conversation list,
  - post-game reactions (e.g. "thanks for the game") postponed until after MVP.
- **Reason:** the thread is short-lived, has two participants and fits the current stack (push with grouping, polling every ~5 s). Chat with friends duplicates WhatsApp, where that conversation happens anyway, and as a separate product (conversation list, unread state, moderation) it would need real-time messaging, deliberately out of v1. Reactions do not feed the attendance loop, and counted on a profile they would become badges.
- **Rejected options:** a single message when sending the invitation; chat with friends; post-game reactions in MVP.
- **To clarify:** whether accepting an invitation requires a message; message length limit.

## D-020 · Blocking and reporting players

- **Date:** 2026-09-22
- **Status:** accepted
- **Decision:**
  - a player can block and unblock another player; the blocked player is not told,
  - a block works both ways: the players do not see each other among available players and cannot invite each other (to a game or as friends); an existing friendship and follows are removed, and pending invitations are cancelled (accepted ones too — D-037),
  - a player can report another player; the report goes to the admin panel,
  - the admin can suspend an account (reversibly) or delete it.
- **Reason:** the app connects strangers and lets them message each other; the App Store (Guideline 1.2) requires blocking and reporting in such apps. Suspension is a milder, reversible response to a report than deletion.
- **Rejected options:** notifying the blocked player; no blocking in MVP.
- **To clarify:** ~~report categories; whether a suspended player sees the reason~~ — resolved in D-086. ~~What happens to a suspended player's invitations~~ — resolved in D-034.

## D-019 · Account deletion with anonymisation

- **Date:** 2026-09-22
- **Status:** accepted
- **Decision:**
  - a player can delete their account in the app; the admin can delete an account from the panel,
  - personal data is deleted and the account anonymised: game history and ratings on the other party's side stay, without data identifying the deleted player,
  - deletion removes relationships and cancels pending invitations (accepted ones too — D-037).
- **Reason:** the App Store requires in-app account deletion (Guideline 5.1.1(v)), and GDPR requires the right to erasure. Anonymisation keeps other players' history and attendance intact.
- **Rejected options:** hard cascading deletion; deletion only on request by email.
- **To clarify:** ~~what happens to the deleted player's messages in threads~~ — resolved in D-048; whether there is a grace period before deletion.

## D-018 · Admin-managed clubs + missing club suggestions

- **Date:** 2026-09-22
- **Status:** accepted; admin panel scope settled in D-087
- **Decision:**
  - the club list is seeded in the database at launch; players do not create clubs,
  - the admin (the project author) adds and edits clubs in the admin panel,
  - a player who does not see their club can suggest it („Nie widzisz swojego klubu? Daj nam znać" — "Can't see your club? Let us know"); the suggestion goes to the admin panel, where the admin creates the club or rejects it.
- **Reason:** control over the list with no duplicates or typos ("Padel Gdynia" vs "Gdynia Padel"), which is essential because clubs drive the list of available players (D-001). Suggestions let the list grow beyond the starting set.
- **Rejected options:** clubs created by players.
- **To clarify:** admin panel scope; proposed: protected `/admin` routes in `apps/web` and a role on the player account, no separate app; whether a suggestion also emails the admin (Resend).

## D-017 · Interface style: calmer, inspired by Sequel

- **Date:** 2026-09-22
- **Status:** accepted; the lime accent superseded by D-055
- **Decision:** complements D-015 in the design system:
  - borderless cards (lighter card background, 24–28 px radius), darker screen background in the dark theme,
  - a large left-aligned title and round icon buttons instead of a navigation bar,
  - a floating pill-shaped navigation: Dziś (Today), Dostępność (Availability), Profil (Profile) + a separate round „Szukam gracza" ("Find a player") button (lime),
  - filters: the active one filled, inactive ones as plain text; buttons as pills,
  - lime only on „Szukam gracza" and on one highlighted element per screen; „Zaproś" ("Invite") is neutral,
  - progress and counters as bars and ticks (e.g. attendance 14/14).
- **Reason:** a calm, clear, unobtrusive interface the author likes (Sequel); one accent instead of several.
- **Rejected options:** 4 tabs with "Available players" in the navigation; a lime „Zaproś" button on every card.
- **To clarify:** ~~font — Manrope or system (SF Pro / Roboto)~~ — resolved in D-055 (Hanken Grotesk); glass effect on iOS 26.

## D-016 · No "match" object: a game invitation with a slot

- **Date:** 2026-09-22
- **Status:** accepted
- **Decision:**
  - the main list shows available players (D-003 unchanged),
  - the app does not create matches or line-ups,
  - the searcher picks a slot and a club, then sends the chosen player a game invitation for that slot,
  - accepting the invitation changes the invitee's availability: the slot is no longer free,
  - after the slot ends, the inviter gets a notification asking for a rating: did the invitee show up, and was their level consistent with what they declared (D-004 — no skill rating on a scale),
  - game history is derived from accepted invitations.
- **Reason:** the app connects two people for a slot; the match and the line-up exist outside it (court booked in Playtomic, the rest of the line-up arranged elsewhere). Fewer objects and screens to build and maintain.
- **Rejected options:** a "match" object with a 4-player line-up, a match screen, a "line-up confirmed" status; a list of "looking for a player" posts.
- **Consequences:** only the invitee is rated; the match screen and the "line-up confirmed" notification disappear.
- **To clarify:** whether the inviter must confirm after acceptance; cancellation by either party; whether the invitee also rates the inviter.

## D-015 · Visual direction: „Kort nocą" (Court at night) with a "ball" accent

- **Date:** 2026-09-17
- **Status:** colours and font superseded by D-055; the two themes (light and dark) still apply; complemented by D-017
- **Decision:** dark court green as the brand colour (`primary`, `hero`), "ball" lime as the only action accent (`highlight`), Manrope font, both themes (light and dark, switchable). Statuses: success, info, warning, error, neutral. Design system: the "Pogramy — design system" artifact.
- **Reason:** a serious, "premium" feel without garishness; green and the ball evoke padel; one clear accent brings a calm base to life.
- **Rejected options:** Grafit (monochrome, no identity), Granat i mosiądz — navy and brass (the serif is less dynamic); Miedź — copper accent (too close to warnings) and Lazur — azure accent (clashes with info).
- **To clarify:** whether green + lime is too generic — the accent may change; swapping it affects only the `highlight*` tokens.

## D-014 · Pogramy invite links: single-use, no automatic relationship

- **Date:** 2026-09-16
- **Status:** accepted; „single-use” and the open points superseded by D-103
- **Decision:**
  - the invite link is single-use, generated for a specific person and consumed at sign-up,
  - redeeming it does not create any relationship automatically,
  - at the end of sign-up the new player sees „Dodać <osoba> do znajomych?" ("Add <person> as a friend?"); "yes" sends a regular friend request, which the inviting player must accept.
- **Reason:** a permanent link could circulate online; posted in a group, it would give the inviter dozens of random friends. Both sides consciously confirm the friendship, consistent with the relationship model (D-012). There is no separate code path — it is the same friend request mechanism.
- **Rejected options:** a permanent player link; automatically adding as a friend after signing up from a link.
- **To clarify:** link expiry and revocation; whether to also offer „Obserwuj" ("Follow") at the end of sign-up; how to pass the token after the app is installed (see `tech-stack.md`).

## D-013 · Availability windows: recurring and one-off

- **Date:** 2026-09-16
- **Status:** accepted
- **Decision:** a player can declare two kinds of windows: recurring (e.g. "Tuesdays 18:00–21:00") and one-off (a specific day and hours).
- **Reason:** recurring windows are the basis and work without the player being in the app; one-off windows let a player offer a specific day outside their usual routine.

## D-012 · Relationships: friends (mutual) and follows (one-way)

- **Date:** 2026-09-16
- **Status:** accepted
- **Decision:** two kinds of relationships between players:
  - **Friends** — a mutual relationship; requires a friend request and its acceptance.
  - **Follows** — a one-way relationship, without the other party's consent. A followed player appears among the follower's available players when available.
  - Friends and followed players are shown among available players regardless of club.
- **Reason:** after a good game you want to see that person's availability, but adding them as a friend feels like a commitment. Following gives visibility without commitment.
- **Rejected options:** a single friend relationship created automatically after a game together.
- **To clarify (later):** whether a followed player knows who follows them; whether they can block it; how friends differ from follows in practice beyond mutuality (e.g. list priority, notifications).

## D-011 · Sign-in: four methods, Apple in MVP

- **Date:** 2026-09-16
- **Status:** accepted; order changed by D-119 (Google on the web first, Apple with the mobile app)
- **Decision:** email + password, magic link, Google and Apple, all in MVP.
- **Reason:** a low barrier to entry on the phone. App Store Guideline 4.8 requires, alongside Google sign-in, an equivalent service that can hide the email (in practice, Apple); our own email sign-in does not satisfy it. An Apple Developer account is needed for publishing anyway.
- **Rejected options:** Apple after MVP; email + password only.

## D-010 · Hosting: Railway + Cloudflare + Resend, no AWS

- **Date:** 2026-09-16
- **Status:** accepted
- **Decision:** API with background jobs and PostgreSQL on Railway (EU region), web as a static SPA on Cloudflare, email via Resend.
- **Reason:** the least maintenance work, cost around USD 10–15/month. The API runs in a Docker container, so moving to a VPS stays easy.
- **Rejected options:** AWS + Terraform (high fixed costs without traffic in a previous project), Hetzner + Dokploy (more maintenance work; an alternative for later), Render (free instance sleeps), Neon (pg-boss exhausts the free tier).

## D-009 · Native apps (Expo) + a separate web app (Vite) instead of a PWA

- **Date:** 2026-09-16
- **Status:** accepted; supersedes D-006
- **Decision:** React Native + Expo for iOS and Android, a separate web app as a Vite SPA with a typical web stack.
- **Reason:** full push notifications without PWA limitations on iOS. Expo can share TypeScript, GraphQL codegen and zod with the monorepo. The separate web app should showcase typical web skills and be able to evolve independently.
- **Rejected options:** PWA, Flutter (new language, no sharing with the monorepo), Expo for web too (one UI, but a less "webby" web app).

## D-008 · Technology stack

- **Date:** 2026-09-16
- **Status:** accepted
- **Decision:** TypeScript across the project; details in `tech-stack.md`. Web: Vite 8, React 19, TanStack Router + Query, shadcn/ui + Tailwind v4, React Hook Form. Mobile: Expo, Expo Router, TanStack Query, RN Reusables + Uniwind. API: Fastify 5, Apollo Server 5, Prisma 7, PostgreSQL, pg-boss. Contract: `schema.graphql` + GraphQL Code Generator. Tests: Vitest, Testing Library, Playwright. CI: GitHub Actions.
- **Reason:** a stack known from a previous project, updated and fitted to the product (push, background jobs, mobile). New elements only where the product needs them.
- **Rejected options:** Next.js (SSR brings nothing to an app behind sign-in, server cost), Apollo Client (duplicates TanStack Query), Mantine (shadcn/ui gives one UI model with mobile), TanStack Form (preference for RHF), WebSockets in MVP.

## D-007 · Second project goal: portfolio

- **Date:** 2026-09-16
- **Status:** accepted
- **Decision:** besides the product goal, the project should be a CV item that demonstrates skills.
- **Consequences:** craftsmanship matters too: architecture, tests, CI, documentation and a readable repository.

## D-006 · PWA instead of a native app, mobile first

- **Date:** 2026-09-16
- **Status:** superseded by D-009
- **Decision:** a PWA installed from a link; design for phones only.

## D-005 · No integration with clubs or booking systems

- **Date:** 2026-09-16
- **Status:** accepted
- **Decision:** no integration with Playtomic, kluby.org or club systems. Courts are booked wherever they always are.
- **Reason:** every integration means negotiations and dependence on someone else's decision. A club will not abandon Playtomic.
- **Rejected options:** court booking, payments and cost splitting, a slot marketplace.

## D-004 · Attendance instead of a skill rating

- **Date:** 2026-09-16
- **Status:** accepted; refined by D-065 (declared level)
- **Decision:** we do not rate playing level on a scale. After the slot we collect two bits: showed up / didn't, and level consistent with what was declared (collection details: D-016).
- **Reason:** the main fear about playing with a stranger is "they won't show up", not "they'll be weaker". A rating is a race that cannot be won (Playtomic, PADLR/OpenSkill).
- **Rejected options:** ELO / OpenSkill rating, statistics and achievements.
- **Open:** the name of the score in the UI (collision with _reliability_ in Playtomic), see `glossary.md`.

## D-003 · Searching by declared availability (inversion)

- **Date:** 2026-09-16
- **Status:** accepted; confirmed 2026-09-22 (D-016)
- **Decision:** the person missing a player searches players who declared availability. They do not create a match and do not wait.
- **Reason:** works without the other party being in the app. Sets the product apart from Playtomic, Lunda and Padel2All.
- **Rejected options:** the "create an open match and wait" model; a list of "looking for a player" posts.

## D-002 · We work alongside Playtomic, not instead of it

- **Date:** 2026-09-16
- **Status:** accepted
- **Decision:** Pogramy only helps find a player. Booking stays where it is.
- **Reason:** competing with Playtomic on polish and reach makes no sense.

## D-001 · Search scope and cold start: clubs + relationships + invite links

- **Date:** 2026-09-16
- **Status:** accepted; clarified by D-036
- **Decision:** three complementary mechanisms:
  1. **Clubs** — the list of available players is based on the clubs a player declared. You look for a player for a slot at a specific club, so you see players who declared that club and are available at that time (availability is shared across clubs, D-036).
  2. **Friends and followed players** — shown among available players regardless of club, when available in the window, even if they did not declare that club (relationship details: D-012).
  3. **Pogramy invite links** — a player invites their regular partners to the app with a single-use link (details: D-014).
- **Reason:** clubs reflect how games are really arranged (the court is already booked at a specific place). Relationships start the social graph from the first games. Invite links solve the cold start: every user brings their own group, so the app makes sense even without a critical mass in a club.
- **Rejected options:** city or radius (a long but poorly targeted list), clubs only (an empty list in clubs with few users).
- **Note:** showing friends and followed players from outside the club is an assumption to test in practice — easy to change.
- **To clarify:** order of the available players list (decide later).

## Out of scope for v1 (summary)

Matches and line-ups as objects · chat with friends · court booking · payments and cost splitting · slot marketplace · Americano/Mexicano · statistics and achievements · skill rating · swipe and regular-partner matching (after MVP) · game clips (after MVP). Reasons in `product-scope.md`.
