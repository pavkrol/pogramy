# Pogramy — product scope

Last updated: 2026-09-25

## Problem

You can't play padel alone — it takes four people. When someone drops out a few hours before a game, the line-up falls apart and the court goes to waste.

Today this is solved in two ways, and both have a flaw:

- **WhatsApp groups** — dense locally but unstructured. A "looking for a fourth at 19:00" message gets lost in the chat, and you don't know anyone's level or whether they'll show up.
- **Playtomic** — has open matches, but it is global and therefore thin locally. In a city with one club (e.g. Gdynia) there is no one to match with. Level ratings are unreliable in practice.

**User:** a padel player who plays regularly and every now and then needs to find someone — or is available to join.

## Positioning

Pogramy does not compete with Playtomic — it works alongside it. You book the court wherever you always do; here you only find the missing player.

**What Pogramy is not:**

- not a court booking system
- does not manage matches or line-ups — it connects two people for a specific slot (D-016)
- does not require the club to change, buy or integrate anything

## Who you see: clubs + relationships + invite links

The search scope relies on three complementary mechanisms (D-001):

1. **Clubs.** You declare the clubs you play at. The club list is managed by the admin; a missing club can be suggested (D-018). You look for a player for a slot at a specific club, so you see players who declared that club and are available at that time. Availability is a set of time windows shared across all of a player's clubs — it is not split per club (D-036).
2. **Friends and followed players.** You see them among available players regardless of club, when they are available in the window (D-012):
   - **friends** — a mutual relationship, after a friend request is accepted,
   - **followed players** — a one-way relationship, without the other party's consent. You enjoyed playing with someone and want to see their availability, but a friendship would feel like too much of a commitment.
3. **Pogramy invite links.** You invite your regular partners to the app with a single-use link (D-014).

Besides searching for a slot, you can browse players from your clubs without a time filter — „Do regularnej gry" ("For regular play"), the second way into „Szukam gracza" (D-025, D-070).

This answers the cold start: no critical mass is needed in the city or the club. Every user brings their own group, so the app makes sense from the first foursome — and in clubs with more users, strangers with a profile and an attendance record join in.

Showing friends and followed players from outside the club is an assumption to test in practice — easy to change.

## Product core

The whole app is one loop. The profile is not a separate feature — it is a precondition for search to work at all, because nobody invites a stranger without knowing how they play and whether they will show up.

```mermaid
flowchart LR
    A[Availability<br/>clubs + time windows] --> B[Profile<br/>side, level]
    B --> C[Find a player<br/>slot + club]
    C --> D[Game invitation<br/>with a slot]
    D --> E[Accepted<br/>slot leaves availability]
    E --> F[After the slot<br/>showed up? level matched?]
    F --> B
    F --> G[Follow / add friend]
    G --> C
```

**There is no "match" object (D-016).** The searcher picks a slot and a club, browses available players and sends the chosen player a game invitation for that slot. The players agree on the club between themselves; the app does not book courts (D-005, D-036). Once the invitee accepts, the slot disappears from their availability. Right after the slot ends, both parties get a notification asking for a rating (D-033): the inviter rates whether the invitee showed up and whether their level was consistent with what they declared; the invitee rates only the inviter's level (D-031). The rating feeds back into the profile — the longer someone plays, the more credible their profile is for the next people.

**The inversion at the core of Pogramy.** The usual model is: someone creates a match and waits. Here the query goes the other way — you're missing someone for today at 19:00 and you search people who declared availability. Nobody needs to be in the app at that moment.

## v1 features

Nothing here needs an algorithm — the hardest technical parts are push notifications and background jobs.

| Screen                           | Contents                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Why                                                                                           |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Schedule (Terminarz)             | The coming days on a vertical timeline: arranged games (accepted invitations with a slot), invitations awaiting a response, availability windows and the forgotten partner reminder on the day it applies (D-055)                                                                                                                                                                                                                                                                                     | Starting point — what I have today and what is waiting for me                                 |
| Find a player (Szukam gracza)    | Slot (day, hours) and club                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Entry to search; the app's main action                                                        |
| Available players (Pasujący)     | Players available at the given club and slot + available friends and followed players, with profile and attendance. You can invite several people for the same slot (D-022)                                                                                                                                                                                                                                                                                                                           | Main screen — this is where the problem gets solved                                           |
| Game invitation                  | Slot, club, message thread between the parties; the invitee accepts or declines. Accepting takes the slot out of their availability and declines their other pending invitations for an overlapping slot (D-027). The thread is read-only after the slot or once the invitation is closed (D-021). After acceptance: „Mam komplet — anuluj pozostałe" ("Team complete — cancel the rest") cancels pending invitations for that slot (D-022). The inviter can reschedule until the slot starts (D-035) | Arranging a game without leaving for a chat app                                               |
| After the slot                   | Inviter: showed up / didn't, level consistent with what was declared. Invitee: inviter's level consistent with what was declared (D-031). Option: follow / add friend                                                                                                                                                                                                                                                                                                                                 | Feeds the profile and relationships, zero effort                                              |
| Availability (Dostępność)        | Clubs you play at + time windows shared across those clubs: recurring (e.g. "Tuesdays 18–21") and one-off (a specific day) (D-036). Club missing from the list → „Nie widzisz swojego klubu? Daj nam znać" ("Can't see your club? Let us know"). Pause availability until a date; pending invitations in that period: decline all or go to invitations (D-026, D-029)                                                                                                                                 | Source data for search — works without the player being in the app                            |
| Club players (Do regularnej gry) | Players from my clubs without a time filter                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Discovering players and finding a regular partner: open a profile, follow, add friend (D-025) |
| Profile                          | Side (right/left), declared level (D–A), playing since, tournament experience (never / a few times / regularly) (D-065), attendance, „Zwykle odwołuje z dużym wyprzedzeniem" ("Usually cancels well in advance") when it applies (D-049). Actions: follow, add friend, invite to a game. Short game clip — after MVP                                                                                                                                                                                  | Proof of level instead of a number nobody trusts                                              |

**Onboarding** — when creating a profile: profile basics and at least one club required, availability suggested, can be skipped (D-024).

**Relationships** — friends (friend request and acceptance) and followed players (one tap, without the other party's consent). Both from a player's profile (D-023).

**Pogramy invite links** (D-014):

- a single-use link generated for a specific person, consumed at sign-up,
- signing up from a link creates no relationship automatically,
- at the end of sign-up the question „Dodać <osoba> do znajomych?" ("Add <person> as a friend?") — "yes" sends a regular friend request, which the inviter must accept,
- a recipient who already has an account sees the same question when opening the link (D-023).

**Sign-in:** email + password, magic link, Google, Apple (D-011).

**Forgotten partner reminder** — every 7 days after the last game two players played together, if both have overlapping availability in the next 7 days and have not arranged another game, each gets a push „Dawno nie graliście z <gracz>…" ("You haven't played with <player> for a while…") with an invite action. Works from the first game (D-051).

**Notification settings** — each type of notification can be turned on or off in the profile, except rating requests and "marked as absent", which feed attendance (D-052, D-053).

**Safety and account:**

- blocking players — the blocked player is not told; the players do not see each other among available players and cannot invite each other (D-020),
- reporting players to the admin (D-020),
- in-app account deletion — with anonymisation; game history and ratings on other players' side stay (D-019).

**Admin panel** (D-018–D-020) — available only to the project author:

- adding and editing clubs, handling missing club suggestions,
- reviewing player reports, suspending and deleting accounts.

**Game history** — who you played with and how often, derived from accepted game invitations. Suggests whom to follow or add as a friend, and builds the social graph that makes the app hard to leave. Deliberately called history, not achievements.

## Attendance instead of level

**We do not compute a skill rating.** Playtomic has a data advantage there and still didn't get it right; PADLR launches with an OpenSkill rating. It is a race that cannot be won. Players declare their level on bands known from americano and mexicano events (D-065), and other players check it after a game.

The real fear about playing with a stranger is not "what if they're weaker", but **"what if they don't show up"**. Nobody measures that.

Mechanism: after the slot ends, the inviter answers two questions with one tap — did the invitee show up, and was their level roughly consistent with what they declared. The invitee rates only the inviter's level; their rating is cancelled if they were marked as absent (D-031). The profile shows only the aggregate. Cancelling an accepted invitation does not affect attendance in MVP (D-028). The profile only gives credit for cancelling early: at least 3 cancelled accepted invitations in the last 90 days, most of them at least 12 hours before the slot → „Zwykle odwołuje z dużym wyprzedzeniem" ("Usually cancels well in advance") (D-049). When cancelling, a player can add a light-hearted sticker from a fixed list, shown to the other party (D-050).

A player marked as absent gets a notification and can report a mistake to the admin, who can void the rating (D-032, to be revisited).

Terminology note: Playtomic already uses the word _reliability_, but for them it means the confidence of the level rating, which grows with the number of results — not attendance. The difference will need explaining, or we use a different word.

## Deliberately out of scope for v1

| Feature                                        | Why not                                                                                                                                                      |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Matches and line-ups as objects                | We connect two people for a slot; the line-up stays outside the app (D-016)                                                                                  |
| Court booking                                  | Requires an agreement with the club — a wall you can't get over. A club won't abandon Playtomic, because it brings players                                   |
| Payments and cost splitting                    | Built into Playtomic; needs integration and dispute handling                                                                                                 |
| Slot marketplace / resale                      | Needs access to the club's inventory. Playtomic sells last-minute alerts in Premium                                                                          |
| Americano / Mexicano                           | Planeta Padla does it better and imports sign-ups from Playtomic and kluby.org                                                                               |
| Statistics and achievements                    | Needs reliable match results, which we don't have. Nobody installs an app for badges                                                                         |
| Skill rating computed from results             | See the section on attendance — a race that cannot be won. Players declare their level instead (D-065)                                                       |
| Game clips                                     | Storage, uploads and file limits — after MVP                                                                                                                 |
| Chat with friends                              | Duplicates WhatsApp; would need a conversation list and real-time messaging. Conversation only in the game invitation thread (D-021)                         |
| Post-game reactions ("thanks for the game")    | Don't feed attendance; counted on a profile they would become badges. After MVP (D-021)                                                                      |
| Clubs created by players                       | Duplicates and typos break the available players list; club suggestions to the admin instead (D-018)                                                         |
| Real-time messaging (WebSockets)               | In MVP push + refetch are enough; GraphQL subscriptions after MVP                                                                                            |
| Search by city / radius                        | A long but poorly targeted list (D-001)                                                                                                                      |
| Availability per club                          | No booking system, so it adds nothing; players agree on the club themselves (D-036)                                                                          |
| Swipe and regular-partner matching             | With few players it runs out after a few cards; needs a matching order algorithm and duplicates relationships. Comes back when clubs have more users (D-025) |
| Searching players by name and outside my clubs | "Club players", profiles and links are enough to start (D-023, D-025)                                                                                        |
| Gender on the profile and a gender filter      | Empty lists with few players, a filter that invites harassment, data without a use. Back when players ask for it (D-066)                                     |
| Permanent player invite link                   | Would circulate online and in groups (D-014)                                                                                                                 |

## Technical decisions

Full stack: `tech-stack.md`. The most important:

**Native apps for iOS and Android (Expo) + a separate web app (Vite SPA).** Full push notifications without PWA limitations. The web app should showcase a typical web stack and be able to evolve independently (D-009).

**Mobile first.** The "who can make it today at 19:00" decision happens on the phone. The web app is complete, but secondary.

**No integration with clubs.** Not with Playtomic, kluby.org or any booking system. Every integration means negotiations and dependence on someone else's decision.

**Cheap at zero traffic.** Railway + Cloudflare + Resend, no AWS (D-010).

## To clarify

- [ ] Game invitation: whether the inviter must confirm after the invitee accepts (D-016).
- [ ] Handling a wrongful "didn't show up" — to be revisited (D-032).
- [ ] Pogramy invite link: expiry and revocation; whether to also offer "Follow" at the end of sign-up; how to pass the token after the app is installed.
- [ ] Follows: whether a followed player knows who follows them and whether they can block it — decide later.
- [ ] How friends differ from followed players beyond mutuality (e.g. list priority, notifications) — decide later.
- [ ] Order of the available players list — decide later.
- [ ] "Club players": order (no algorithm) and filters (D-025).
- [ ] Admin panel: scope and form (proposal: `/admin` routes in `apps/web`, a role on the account) (D-018).
- [ ] Account deletion: what happens to message content in threads; grace period (D-019).
- [ ] Player reports: categories; whether a suspended player sees the reason (D-020).
- [ ] When the single rating reminder is sent (D-033).
