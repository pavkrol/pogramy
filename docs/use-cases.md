# Pogramy — use cases

Last updated: 2026-12-28. Draft. Sources: `product-scope.md`, `decisions.md` (up to D-119), `glossary.md`.

A use case that does not work yet says "Not built yet" in its notes.

IDs carry an area prefix (e.g. `GAME-04`), so new use cases can be added without renumbering the rest. The same IDs are used in GitHub issues.

Diagrams use Mermaid because GitHub renders it natively. Mermaid has no UML use-case notation, so this is an approximation: an actor is a box with an icon, a use case is an oval, and `«include»` and `«extend»` are dashed lines.

## Actors

| Actor                | Kind                    | Description                                                                              |
| -------------------- | ----------------------- | ---------------------------------------------------------------------------------------- |
| Guest                | primary                 | A person without an account, including someone who opened a Pogramy invite link.         |
| Player               | primary                 | A signed-in user.                                                                        |
| Inviter              | primary, role of Player | A player who sends a game invitation for a slot.                                         |
| Invitee              | primary, role of Player | A player who received a game invitation.                                                 |
| Admin                | primary                 | The project author; admin panel (D-018).                                                 |
| Scheduler            | initiating              | Background jobs (pg-boss): expiry, reminders, rating requests.                           |
| Identity provider    | secondary               | Google, Apple.                                                                           |
| Notification service | secondary               | Expo Push, Resend. Involved in most use cases; left out of the diagrams for readability. |

Inviter and Invitee are roles of the same account, not separate users.

## Use cases

### Account (ACC)

| ID     | Use case                     | Actor                    | Notes                                                                                                                                                                                                                                                                        |
| ------ | ---------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ACC-01 | Sign up                      | Guest, Identity provider | Email + password, Google, Apple. Requires accepting the terms and privacy policy, shown with every sign-up method. Ends with onboarding (PRO-01). Not built yet: Google (web first) and Apple (with the mobile app, D-119); there are no terms yet, only the privacy policy. |
| ACC-02 | Sign in                      | Guest, Identity provider | Password, magic link, Google, Apple (D-011). Not built yet: Google (web first) and Apple (with the mobile app, D-119).                                                                                                                                                       |
| ACC-03 | Verify email                 | Player                   |                                                                                                                                                                                                                                                                              |
| ACC-04 | Reset password               | Guest                    |                                                                                                                                                                                                                                                                              |
| ACC-05 | Sign out                     | Player                   |                                                                                                                                                                                                                                                                              |
| ACC-06 | Delete account               | Player                   | From „Profil”, confirmed by typing the name; immediate anonymisation; removes relationships, cancels pending and accepted invitations, and the other parties get a push; a confirmation email (D-019, D-037, D-093).                                                         |
| ACC-07 | Enable notifications         | Player                   | System permission and device registration. Without it, email is the fallback channel. Not built yet: comes with the mobile app (D-096).                                                                                                                                      |
| ACC-08 | Manage notification settings | Player                   | „Ustawienia” › „Powiadomienia”: a switch for each email a player can turn off (later also push); the report email, sign-in emails, rating requests and "marked as absent" cannot be turned off (D-052, D-053, D-096).                                                        |
| ACC-09 | View notifications           | Player                   | „Powiadomienia”: what happened in the last 30 days, unread ones marked; opening an entry marks it as read and goes to the invitation or the game (D-096).                                                                                                                    |
| ACC-10 | Try the demo account         | Guest                    | „Wypróbuj konto demo” signs into the shared demo account; a welcome dialog explains it. No account deletion; the data goes back to the start every midnight (SYS-06, D-106).                                                                                                 |

### Profile (PRO)

| ID     | Use case                             | Actor  | Notes                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------ | ------------------------------------ | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PRO-01 | Complete onboarding                  | Player | Required: profile basics and at least one club (at most 10, active only); activities and „Opis” are optional (D-093, D-102). Completed once; later changes go through PRO-02 (clubs included) and AVL-01. Availability suggested, can be skipped (D-024, D-064).                                                                                                                                            |
| PRO-02 | Edit profile                         | Player | „Profil”: name, side, playing since, declared level (a new level counts level ratings anew), activities, „Opis” (checked before others see it, D-105) and clubs, saved together (D-100, D-102); „Podgląd profilu” shows it as others do (D-065, D-093).                                                                                                                                                     |
| PRO-03 | View a player's profile              | Player | Opened by tapping a player card in either search (D-075). „Opis” at the top of „O graczu” when there is one (D-102). Attendance, game history, „Zwykle odwołuje z dużym wyprzedzeniem" ("Usually cancels well in advance") when it applies (D-049). Actions: invite to a game, write a message (MSG-01), follow, add friend, block, report. Not built yet: game history and the early cancelling note.      |
| PRO-04 | Ask for a review of rejected content | Player | Under the field in „Profil”. „Poproś o sprawdzenie” on a description or photo the model rejected, once per version (a photo: while its files are kept, 30 days); goes to ADM-09 (D-105).                                                                                                                                                                                                                    |
| PRO-05 | Add or change the profile photo      | Player | „Profil” and onboarding step 1, optional. Crop under a round frame; a new photo waits for the check („W weryfikacji”: SYS-05, then ADM-09 when unclear), the previous approved one stays visible until then; a rejection shows its reason under the field; „Usuń” removes both (D-108). On the demo account both buttons are disabled with „Na koncie demonstracyjnym nie można zmieniać zdjęcia.” (D-113). |

### Availability (AVL)

| ID     | Use case                     | Actor  | Notes                                                                                                                                                                                                                                                                                        |
| ------ | ---------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AVL-01 | Declare clubs                | Player | Chosen from the admin-managed list (D-018). Changed in „Profil” with the other answers, or on its own in „Dostępność” and „Szukam gracza” (D-100).                                                                                                                                           |
| AVL-02 | Suggest a missing club       | Player | „Nie widzisz swojego klubu? Daj nam znać" ("Can't see your club? Let us know") (D-018). Not built yet.                                                                                                                                                                                       |
| AVL-03 | Manage recurring windows     | Player | UI: „Co tydzień”. The same hours on several weekdays at once, edited as a group; overlapping windows merge; 6:00–24:00, 30-minute steps, at least an hour (D-013, D-068). Windows apply to all of the player's clubs (D-036). Changing windows does not affect existing invitations (D-034). |
| AVL-04 | Manage one-off windows       | Player | UI: „Jednorazowo”. A specific day, today or later, at most a year ahead; same time rules as AVL-03 (D-013, D-068). Windows apply to all of the player's clubs (D-036). Changing windows does not affect existing invitations (D-034).                                                        |
| AVL-05 | Pause or resume availability | Player | Until a chosen date; windows stay saved. Pending invitations in that period: "Decline all" or "Go to invitations" (D-026, D-029). Not built yet.                                                                                                                                             |

### Game (GAME)

| ID      | Use case                        | Actor            | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------- | ------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| GAME-01 | Find a player for a slot        | Inviter          | A day, by default the whole day, or with chosen hours (D-095), + the viewer's clubs (all by default) → players free for the whole slot, or free at any time that day; with no club chosen also friends and followed players from other clubs, with chosen clubs only players of those clubs. Leaves out blocks, paused accounts, players with an arranged game at that time and players who declined the viewer for an overlapping slot. Level, side and relationship filters on the client (D-001, D-012, D-034, D-036, D-071).                 |
| GAME-02 | Browse club players             | Player           | No time filter, for discovering players. The „Do regularnej gry” way into „Szukam gracza”, not a separate screen (D-025, D-070). Players of the viewer's clubs (all by default) with their recurring windows, never one-off ones; with no club chosen also friends and followed players from other clubs. Paused players stay on the list (D-026). Order: players with recurring windows first (friends, followed, the rest, by name), then those without. Level, side and relationship filters on the client, no day filter, no paging (D-073). |
| GAME-03 | Send a game invitation          | Inviter          | From a profile, or with the „Zaproś” shortcut on a card in the slot search, also for a slot outside the invitee's availability. Always for a specific slot (day + hours) and a club: one of the inviter's clubs or another active club. Many invitations for the same slot (D-022). After a decline, the same player cannot be invited again for an overlapping slot (D-034, D-075).                                                                                                                                                             |
| GAME-04 | Accept a game invitation        | Invitee          | Takes the slot out of the invitee's availability and declines their overlapping invitations (D-016, D-027). Scenario below.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| GAME-05 | Decline a game invitation       | Invitee          | On the invitation card on „Start” or on „Zaproszenia”, one tap, a toast afterwards; no confirmation (D-078).                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| GAME-06 | Cancel a game invitation        | Inviter, Invitee | The inviter withdraws a pending invitation; either party cancels an arranged game until the slot starts. Returns the slot to availability; no effect on attendance in MVP (D-028). Optional message (at most 200 characters) shown to the other party (D-079). Scenario below. Cancelling an accepted invitation 12 h or more before the slot counts towards „Zwykle odwołuje z dużym wyprzedzeniem" (D-049).                                                                                                                                    |
| GAME-07 | Team complete — cancel the rest | Inviter          | Cancels pending invitations for the same club and identical slot with reason `slotFilled` (D-022, D-034, D-040, D-079). Scenario below.                                                                                                                                                                                                                                                                                                                                                                                                          |
| GAME-08 | Write in the invitation thread  | Inviter, Invitee | Replaced by the conversation between the two players: MSG-02 (D-074).                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| GAME-09 | View the „Start” screen         | Player           | „Start”: tiles for what needs attention (invitations, changes in games, missing availability, unread conversations), then a timeline from today with week headers, loading up to 8 weeks ahead: arranged games, invitations to answer, cancellations by the other party and the free time left, with how many visible players are free then too (D-055, D-085). The forgotten partner reminder comes with SYS-04.                                                                                                                                |
| GAME-10 | Rate the invitee after the slot | Inviter          | „Czy gracz pojawił się na meczu?” Tak/Nie; after „Tak” the level: correct, should be higher, should be lower (D-004, D-031, D-091).                                                                                                                                                                                                                                                                                                                                                                                                              |
| GAME-11 | View game history               | Player           | From accepted invitations. Not built yet.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| GAME-12 | Rate the inviter's level        | Invitee          | Level only, the same three answers; cancelled if the invitee is marked as absent (D-031, D-091).                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| GAME-13 | Dispute a no-show rating        | Invitee          | From the „Nieobecność na meczu” tile on Start: a required description, optionally the pair's conversation; within 7 days, at most 5 in 30 days, unless an admin blocked it (D-032, D-092).                                                                                                                                                                                                                                                                                                                                                       |
| GAME-14 | Reschedule an invitation        | Inviter          | Pending or accepted, until the slot starts. Old → `cancelled` (`rescheduled`), new `pending`; an accepted one must be accepted again; both stay in the same conversation (D-035, D-074). The invitee asks for a change in the conversation. Not built yet.                                                                                                                                                                                                                                                                                       |

### Relationships (REL)

| ID     | Use case                           | Actor  | Notes                                                                                                                                           |
| ------ | ---------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| REL-01 | Send a friend request              | Player | From a profile, after a rating or after signing up from a link (D-023). A request to someone who already sent one becomes a friendship (D-101). |
| REL-02 | Accept or decline a friend request | Player | On the profile or in „Znajomi”; accepting removes following in both directions; declining is silent (D-101).                                    |
| REL-03 | Remove a friend                    | Player |                                                                                                                                                 |
| REL-04 | Follow / unfollow                  | Player | No consent from the other party (D-012); not between friends (D-101).                                                                           |
| REL-05 | Manage relationships               | Player | „Znajomi”: friends with requests, followed players, followers (read-only); no list of blocked players (D-086, D-101).                           |

### Pogramy invite links (REF)

| ID     | Use case                             | Actor  | Notes                                                                                                                           |
| ------ | ------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| REF-01 | Generate and share a link            | Player | One permanent link per player, shared or copied from „Zaproś do aplikacji” (D-103).                                             |
| REF-02 | Revoke a link                        | Player | „Utwórz nowy link” replaces it; the old one stops working at once (D-103).                                                      |
| REF-03 | Sign up from a link                  | Guest  | Extends ACC-01; after onboarding „Dodać do znajomych?" with the inviter's card, „Dodaj do znajomych" or „Pomiń" (D-014, D-103). |
| REF-04 | Open a link with an existing account | Player | The same question, unless the two are friends or a request is already sent (D-023, D-103).                                      |

### Messages (MSG)

D-074, D-081, D-086.

| ID     | Use case                            | Actor  | Notes                                                                                                                                                                                                                                   |
| ------ | ----------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MSG-01 | Start a conversation                | Player | „Napisz” in a player's profile or on an invitation card, with a player of the viewer's clubs, a friend or a followed player; never across a block (D-074, D-075, D-081). Scenario below.                                                |
| MSG-02 | Write in a conversation             | Player | One to one, plain text up to 1000 characters, no editing or deleting. Invitations between the two appear as entries with their current status. Limits against spam; push later (D-047, D-074, D-081). Scenario below.                   |
| MSG-03 | View messages („Wiadomości”)        | Player | Conversations, newest activity first, unread ones marked; the navigation item shows that something is unread (D-074, D-081).                                                                                                            |
| MSG-04 | Block or report from a conversation | Player | „Zablokuj” and „Zgłoś” in the „⋯” menu (phones, tablets) or the header (desktop); a report carries a copy of the conversation. After a block the conversation is read-only for both; only the blocker learns why (D-020, D-046, D-086). |

### Safety (SEC)

| ID     | Use case                  | Actor  | Notes                                                                                                                                                                                                                                                                                                                                                                                   |
| ------ | ------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEC-01 | Block or unblock a player | Player | From the profile or the conversation, after a confirmation. The blocked player is not told; removes relationships and cancels pending and accepted invitations between the two in one transaction; the other party sees an ordinary cancellation, later also a push. „Odblokuj” on the reduced profile or in the conversation; no list of blocked players (D-020, D-037, D-046, D-086). |
| SEC-02 | Report a player           | Player | From a profile or a conversation: a reason (radio), a description up to 500 characters (required for „Inne”), optionally „Zablokuj też tego gracza”. A report from a conversation includes a copy of it; stored for the admin panel (D-020, D-048, D-086).                                                                                                                              |

### Admin panel (ADM)

D-018, D-087. Desktop only, under `/admin`; every action goes to the audit log.

| ID     | Use case                       | Actor | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------ | ------------------------------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ADM-01 | Manage clubs                   | Admin | „Kluby”: add and edit name, city, address; hide (`active = false`) without confirmation (D-018, D-087).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ADM-02 | Review club suggestions        | Admin | Create the club (optionally edited) or reject; built together with suggesting a club (D-018, D-087). Not built yet.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ADM-03 | Review player reports          | Admin | „Zgłoszenia”: „Potwierdzone” or „Odrzucone” with a required admin note and an optional message to the reporter, or „Zawieś konto”; opening the conversation copy is logged. No-show disputes come with ratings (D-020, D-032, D-087). Scenario below.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ADM-04 | Suspend or restore an account  | Admin | From „Gracze” or a report: reason from the report list, no end date; cancels invitations (`accountClosed`), signs out, emails the reason and how to appeal (reply to the email) (D-020, D-034, D-087). Scenario below.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ADM-05 | Delete a player's account      | Admin | From the row's „⋯” menu in „Gracze”, confirmed by typing the name; anonymisation as in ACC-06, never an admin; email to the player, entry in the log (D-019, D-087, D-093).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ADM-06 | Grant or revoke the admin role | Admin | From „Gracze”, with a confirmation; never the own role or the last admin. Only to an active player who completed onboarding; others are listed greyed out with their status (D-087).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ADM-07 | View the audit log             | Admin | „Dziennik”: every admin action and every opened conversation copy, searchable by admin, player or club; kept 2 years (D-087).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ADM-08 | Create a report as an admin    | Admin | Later, not built yet. „Zgłoszenia”: the admin adds a report, e.g. after an appeal against an earlier one, optionally linked to a related report. Every report gets a unique number shown in its own column, and the table can be searched by it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ADM-09 | Review profile content         | Admin | „Treści” (`/admin/content`): photos and descriptions, filtered by „Do sprawdzenia” (content the model sent to review, that failed 3 checks, or whose owner asked for a review), „Odrzucone przez model” and „Zatwierdzone przez model” (past 30 days), without the demo world, with the model's decision, categories and reason. „Zatwierdź” shows the content and replaces the approved photo; „Odrzuć” asks for the reason a player sees next to the content, and deletes a photo's files; „Inne naruszenie zasad” asks for a message the player sees instead of the category; the admin can overturn the model's decision; every decision goes to the audit log, and the owner hears about a rejection, or an approval they waited for, in „Powiadomienia” and by email (D-105, D-108). |
| ADM-10 | View demo account activity     | Admin | „Demo”: visits to the demo account of the last 30 days, the latest first, with their length, number of actions and of rejected ones; „Pokaż działania” lists one visit's sign-in and mutations with their time and rejection reason. No IP address, browser or content (D-112).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

### Scheduler (SYS)

| ID     | Use case                         | Actor     | Notes                                                                                                                                                                                                                                                                                                                                                                                             |
| ------ | -------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SYS-01 | Expire an unanswered invitation  | Scheduler | When the slot starts: a pg-boss cron at :00 and :30, 6:00–23:30 Warsaw time, sets `pending` → `expired` with `closedAt`; no notification (D-080).                                                                                                                                                                                                                                                 |
| SYS-02 | Remind about an arranged game    | Scheduler | 2 h before the slot starts, both parties: an entry in „Powiadomienia” and an email (D-096).                                                                                                                                                                                                                                                                                                       |
| SYS-03 | Request a post-game rating       | Scheduler | To both parties, right after the slot ends, at any time of day (D-033); in the app: the Start tile and the game card. One push reminder later; expires after 7 days (D-091). Triggers GAME-10 and GAME-12.                                                                                                                                                                                        |
| SYS-04 | Remind about a forgotten partner | Scheduler | Every 7 days after the last game of a pair, if both have overlapping windows in the next 7 days and no later accepted invitation between them. Push to both, with an invite action (GAME-03). Skips blocks, paused and closed accounts. Can be turned off (D-051, D-052). Not built yet.                                                                                                          |
| SYS-05 | Check profile content            | Scheduler | Descriptions and photos (D-105). A pg-boss job every minute after a description or photo changes (a photo as its stored 512 px WebP): Claude Haiku 5.5 returns `allow`, `reject` or `review`; on an error the content stays `pending` and is asked again after 1 and 5 minutes, after 3 failures or a refusal it goes to ADM-09; never approved on an error. Demo world: never to ADM-09 (D-105). |
| SYS-06 | Reset the demo world             | Scheduler | Every midnight (Warsaw), at start-up when the demo account is missing, and by hand: removes what the demo world did, ends the demo account's sessions and builds it again, days counted from the reset (D-106, D-116).                                                                                                                                                                            |

## Diagrams

### Account, profile and availability

```mermaid
flowchart LR
    Guest["👤 Guest"]
    Player["👤 Player"]
    IdP["👤 Identity provider"]

    ACC01(["ACC-01 Sign up"])
    ACC02(["ACC-02 Sign in"])
    ACC04(["ACC-04 Reset password"])
    ACC06(["ACC-06 Delete account"])
    ACC07(["ACC-07 Enable notifications"])
    PRO01(["PRO-01 Complete onboarding"])
    PRO02(["PRO-02 Edit profile"])
    AVL01(["AVL-01 Declare clubs"])
    AVL02(["AVL-02 Suggest a missing club"])
    AVL03(["AVL-03 Recurring windows"])
    AVL04(["AVL-04 One-off windows"])
    AVL05(["AVL-05 Pause availability"])

    Guest --- ACC01
    Guest --- ACC02
    Guest --- ACC04
    ACC01 --- IdP
    ACC02 --- IdP
    ACC01 -.->|«include»| PRO01
    PRO01 -.->|«include»| PRO02
    PRO01 -.->|«include»| AVL01
    AVL02 -.->|«extend»| AVL01

    Player --- ACC06
    Player --- ACC07
    Player --- PRO02
    Player --- AVL01
    Player --- AVL03
    Player --- AVL04
    Player --- AVL05
```

### Game loop

```mermaid
flowchart LR
    Inviter["👤 Inviter"]
    Invitee["👤 Invitee"]
    Sched["⏱ Scheduler"]

    GAME01(["GAME-01 Find a player for a slot"])
    GAME03(["GAME-03 Send a game invitation"])
    GAME04(["GAME-04 Accept invitation"])
    GAME05(["GAME-05 Decline invitation"])
    GAME06(["GAME-06 Cancel invitation"])
    GAME07(["GAME-07 Team complete"])
    GAME10(["GAME-10 Rate the invitee"])
    GAME12(["GAME-12 Rate the inviter's level"])
    GAME13(["GAME-13 Dispute a no-show"])
    GAME14(["GAME-14 Reschedule"])
    SYS01(["SYS-01 Expire invitation"])
    SYS02(["SYS-02 Game reminder"])
    SYS03(["SYS-03 Request rating"])
    SYS04(["SYS-04 Forgotten partner"])

    Inviter --- GAME01
    Inviter --- GAME03
    Inviter --- GAME07
    Inviter --- GAME06
    Inviter --- GAME14
    Inviter --- GAME10
    GAME03 -.->|«extend»| GAME01

    Invitee --- GAME04
    Invitee --- GAME05
    Invitee --- GAME06
    Invitee --- GAME12
    Invitee --- GAME13

    Sched --- SYS01
    Sched --- SYS02
    Sched --- SYS03
    Sched --- SYS04
    SYS04 -.->|«extend»| GAME03
    SYS03 -.->|«include»| GAME10
    SYS03 -.->|«include»| GAME12
```

### Discovery, relationships, invite links and safety

```mermaid
flowchart LR
    Guest["👤 Guest"]
    Player["👤 Player"]

    GAME02(["GAME-02 Browse club players"])
    PRO03(["PRO-03 View a player's profile"])
    REL01(["REL-01 Send a friend request"])
    REL02(["REL-02 Accept / decline"])
    REL03(["REL-03 Remove a friend"])
    REL04(["REL-04 Follow"])
    REL05(["REL-05 Manage relationships"])
    REF01(["REF-01 Generate a link"])
    REF02(["REF-02 Revoke a link"])
    REF03(["REF-03 Sign up from a link"])
    REF04(["REF-04 Open a link with an account"])
    SEC01(["SEC-01 Block a player"])
    SEC02(["SEC-02 Report a player"])

    Player --- GAME02
    Player --- PRO03
    GAME02 -.->|«extend»| PRO03
    REL01 -.->|«extend»| PRO03
    REL04 -.->|«extend»| PRO03
    SEC01 -.->|«extend»| PRO03
    SEC02 -.->|«extend»| PRO03

    Player --- REL02
    Player --- REL03
    Player --- REL05
    Player --- REF01
    Player --- REF02
    Player --- REF04
    REF04 -.->|«extend»| REL01

    Guest --- REF03
    REF03 -.->|«extend»| REL01
```

### Messages

```mermaid
flowchart LR
    Player["👤 Player"]

    MSG01(["MSG-01 Start a conversation"])
    MSG02(["MSG-02 Write in a conversation"])
    MSG03(["MSG-03 View messages"])
    MSG04(["MSG-04 Block or report"])
    PRO03(["PRO-03 View a player's profile"])
    GAME03(["GAME-03 Send a game invitation"])

    Player --- MSG01
    Player --- MSG02
    Player --- MSG03
    MSG01 -.->|«extend»| PRO03
    MSG04 -.->|«extend»| MSG02
    GAME03 -.->|«include»| MSG02
```

### Admin panel

```mermaid
flowchart LR
    Admin["👤 Admin"]

    ADM01(["ADM-01 Manage clubs"])
    ADM02(["ADM-02 Review club suggestions"])
    ADM03(["ADM-03 Review player reports"])
    ADM04(["ADM-04 Suspend / restore account"])
    ADM05(["ADM-05 Delete a player's account"])

    Admin --- ADM01
    Admin --- ADM02
    Admin --- ADM03
    Admin --- ADM04
    Admin --- ADM05
    ADM02 -.->|«include»| ADM01
    ADM04 -.->|«extend»| ADM03
    ADM05 -.->|«extend»| ADM03
```

## Key scenarios

### GAME-03 Send a game invitation

- **Preconditions:** the inviter finished onboarding; the invitee is an active player and they do not block each other.
- **Main scenario:**
  1. The inviter taps „Zaproś” on a card in „Na konkretny termin”, or „Zaproś do gry” in the player's profile (D-075).
  2. The panel shows the player, the day (already chosen when coming from the slot search), empty hours and a dropdown of the inviter's clubs; its last option „Inny klub…” opens the list of all active clubs. From the slot search a hint shows the player's free time that day.
  3. The inviter picks the hours and the club and chooses „Wyślij zaproszenie”.
  4. The system creates a `pending` invitation (D-076). In the slot search the card shows the „pending” icon instead of „Zaproś”.
- **Alternative scenarios:**
  - 3a. The slot is shorter than an hour, outside 6:00–24:00 or has already started: the fields show the error.
  - 4a. A pending invitation to this player for an overlapping slot exists (`DUPLICATE_INVITATION`), the player declined this inviter for an overlapping slot (`REINVITE_NOT_ALLOWED`, D-034), there are already 3 pending invitations to this player (`TOO_MANY_PENDING_INVITATIONS`) or 30 invitations were sent in the last hour (`RATE_LIMITED`): the panel shows the message above the send button.
- **Notes:** the slot may lie outside the invitee's availability (D-034). Push notifications come later; until then the invitee sees the invitation in the app (GAME-04).

### GAME-04 Accept a game invitation

- **Preconditions:** the invitation is `pending`, the slot has not started, the players do not block each other.
- **Main scenario:**
  1. The invitee sees the invitation card on „Start” or on „Zaproszenia” → „Otrzymane”: the inviter (the name opens the profile), the day and hours, the club. Until seen it carries „Nowe” (D-078).
  2. They choose „Przyjmij”.
  3. In one transaction the system sets the status to `accepted`, takes the slot out of the invitee's availability and declines their other pending invitations for an overlapping slot (`declined`, reason `slotTaken`) (D-027).
  4. A toast confirms „Zaproszenie przyjęte”; the card becomes an arranged game on „Start” for both players.
  5. Later: the inviter gets a push (and an email), inviters of the declined invitations a push saying the player is already busy; until then the game carries „Nowe” for the inviter, with a dot at „Start” (D-079); the inviter sees „Team complete — cancel the rest” (GAME-07).
- **Alternative scenarios:**
  - 3a. The invitee already has an arranged game at that time (`SLOT_TAKEN`): the card says so.
  - 3b. The invitation was cancelled, declined or expired in the meantime (`INVALID_STATE`), or the slot has started (`SLOT_IN_PAST`): the card says so.
- **Rule:** an invitation is not edited in place; changing the slot uses "Reschedule" (GAME-14, D-035).

### GAME-06 Cancel a game invitation

- **Preconditions:** the slot has not started; a pending invitation is cancelled by its inviter, an accepted one by either party.
- **Main scenario:**
  1. The player chooses „Odwołaj” on the game card on „Start” or on a sent invitation on „Zaproszenia” → „Wysłane”.
  2. The sheet „Odwołać grę?” or „Odwołać zaproszenie?” shows the other player, the day, hours and club, and an optional „Wiadomość” ("Message").
  3. The player chooses „Odwołaj grę” or „Odwołaj zaproszenie”.
  4. The system sets the status to `cancelled` with reason `byInviter` or `byInvitee` and stores the message (D-079). A toast confirms it.
  5. Until the slot starts the other party sees a greyed card „Odwołane” with the message on „Start”, marked „Nowe” with a dot at „Start” until seen. Push notifications come later.
- **Alternative scenarios:**
  - 2a. The message is longer than 200 characters: the field shows the error.
  - 4a. The invitation was cancelled, declined or expired in the meantime (`INVALID_STATE`), or the slot has started (`SLOT_IN_PAST`): the sheet says so.
- **Notes:** the invitee does not withdraw a pending invitation; they decline it (GAME-05).

### GAME-07 Team complete — cancel the rest

- **Preconditions:** the inviter has an accepted invitation for the slot and club, and pending invitations for the same club and identical slot; the slot has not started.
- **Main scenario:**
  1. Under the arranged game on „Start” the inviter sees how many invitations for that slot wait for an answer, „Mam komplet — odwołaj pozostałe” ("Team complete — cancel the rest") and „Zobacz zaproszenia”, which opens „Wysłane” (D-079).
  2. The inviter chooses „Mam komplet — odwołaj pozostałe”.
  3. In one transaction the system sets all of this inviter's pending invitations with the same club, start and end to `cancelled` with reason `slotFilled` (D-040). A toast confirms it.
  4. Each invitee sees a greyed card „Skład już pełny” ("The team is already complete") on „Start”, marked „Nowe” until seen. Later also a push.
- **Notes:** accepted invitations stay. The inviter cancels extra accepted ones manually (GAME-06), with a message. Invitations for another time or club stay pending.

### MSG-01 Start a conversation

- **Preconditions:** the other player is in the viewer's clubs, a friend, followed, or has a game invitation with the viewer; no block between them; both accounts are active (D-081).
- **Main scenario:**
  1. The player chooses „Napisz” in the other player's profile or on an invitation card.
  2. The system opens their conversation; if the pair has none yet, an empty one is shown and created with the first message (D-081).
- **Alternative scenarios:**
  - 1a. The other player is not visible to the viewer (other clubs, not a friend or followed) or blocks the viewer: „Napisz” is not shown; the API answers `NOT_FOUND` (SR-AUTHZ-07, D-046).

### MSG-02 Write in a conversation

- **Preconditions:** the conversation belongs to the viewer; no block; the other account is not deleted.
- **Main scenario:**
  1. The conversation shows the 20 newest messages and invitation entries, the viewer's on the right, the other player's on the left; scrolling to the top loads 20 older ones.
  2. Opening it marks the other player's messages as read.
  3. The player writes up to 1000 characters and sends.
  4. The message appears at the bottom; the other player sees it within about 5 s if the conversation is open, otherwise as unread on „Wiadomości”. Push comes later.
- **Alternative scenarios:**
  - 3a. The message is empty or longer than 1000 characters: the field shows the error.
  - 4a. Ten messages wait for the first reply and the two are not friends and have no accepted game (`WAITING_FOR_REPLY`), or a rate limit is reached (`RATE_LIMITED`): the message is not sent and the composer says why.
  - 4b. The other account was deleted: the conversation is read-only, with „Usunięte konto” and „Wiadomość usunięta” (D-081).

### ADM-03 Review a player report

- **Preconditions:** the viewer is an admin, on desktop.
- **Main scenario:**
  1. „Zgłoszenia” lists open reports, newest first and sortable by date, reported player and status: reported player, reason, reporter, date.
  2. The admin opens one: reason, description, the copy of the conversation (opening it is logged), earlier reports against the player and earlier suspensions.
  3. The admin chooses „Potwierdzone” (the player broke the rules) or „Odrzucone” (no violation), writes „Notatka dla adminów” (required) and optionally „Wiadomość do zgłaszającego”.
  4. The report leaves „Otwarte”; a confirmed one counts in the player's history; the audit log gets the entry. The reported player is not told and their account does not change.
- **Alternative scenarios:**
  - 3a. The admin suspends the reported player from the report (ADM-04), with the same two fields; the report is confirmed with it.
  - 2b. A no-show dispute („Spór o nieobecność”, GAME-13) shows the match, the reporter's attendance and recent disputes; „Unieważnij ocenę” confirms it and voids the no-show, bringing back the invitee's level rating, „Odrzuć” keeps the rating. It cannot lead to a suspension; „Zablokuj spory o nieobecność” turns the reporter's disputes off (D-092).
  - 4a. Later: the reporter gets a notification with the message, or a standard text for the decision (notifications module).

### ADM-04 Suspend an account

- **Preconditions:** the viewer is an admin; the account is active.
- **Main scenario:**
  1. From „Gracze” or a report the admin chooses „Zawieś konto”.
  2. The admin picks a reason („Nękanie lub obraźliwe wiadomości”, „Spam lub oszustwo”, „Fałszywe konto”, „Inne” with a description) and confirms.
  3. In one transaction: the account is suspended, its pending and accepted invitations are cancelled (`accountClosed`), its sessions are revoked, the audit log gets the entry.
  4. The player gets an email with the reason and that they can appeal by replying to it.
- **Alternative scenarios:**
  - 1a. The account belongs to an admin: the role is taken away first (ADM-06).
  - 2a. „Inne” without a description: the form asks for it.
  - 4a. After an appeal the admin chooses „Przywróć”; the account is active again, cancelled invitations stay cancelled.

## Business rules

- A game invitation is not edited in place. Rescheduling (inviter only, until the slot starts) cancels the old invitation with reason `rescheduled` and creates a new `pending` one in the same conversation (D-035, D-074).
- After a decline (`byInvitee`) the same inviter cannot invite the same player again for an overlapping slot (D-034).
- Inviting for a slot outside the invitee's availability is allowed (D-034).
- Availability windows apply to all of a player's clubs; availability is not split per club (D-036).
- Changing availability windows or clubs does not change existing invitations (D-034).
- Blocking, deleting or suspending an account cancels pending and accepted invitations between the affected players; the other party always gets a push (D-034, D-037).
- Signing in with Google or Apple on an existing email links to that account instead of creating a second one.
- Sign-up requires accepting the terms and privacy policy.
- A block works both ways: the players do not see each other in lists and cannot invite each other.
- A paused player does not appear among available players but is visible in "Club players".
- The inviter rates the invitee's attendance and level, the invitee rates only the inviter's level; a cancelled invitation is not rated (D-028, D-031).
- The rating request goes out right after the slot ends, at any time of day (D-033).
- Marking a player as absent cancels the level rating given by the absent player; voiding by the admin restores it (D-031, D-032).
- Individual ratings are never shown, only the aggregate (D-031).
- Cancelling an accepted invitation does not affect attendance in MVP (D-028). The profile shows „Zwykle odwołuje z dużym wyprzedzeniem" ("Usually cancels well in advance") after at least 3 cancelled accepted invitations in the last 90 days, most of them at least 12 h before the slot (D-049).
- A cancellation message is optional, plain text, at most 200 characters (D-079).
- The forgotten partner reminder repeats every 7 days after a pair's last game until they play again (D-051).
- Accepting an invitation declines the invitee's other pending invitations for an overlapping slot (D-027).

## Open

- Whether the inviter must confirm after the invitee accepts (D-016).
- When the single rating reminder is sent (D-033); a push only, so it comes with the mobile app (D-091).
