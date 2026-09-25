# Pogramy — glossary

One concept = one name in the UI, in the docs and in the code. The UI is Polish-first, so each term lists the Polish UI label, a working English label and the name of the entity or field in the code. _(working)_ means the UI name is not settled yet. Enum values appear in camelCase in the docs; in code they are UPPER_SNAKE_CASE (`pending` → `PENDING`).

## Structure

| Term (EN)       | UI (PL)          | In code          | Definition                                                                                                                                                                            |
| --------------- | ---------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Player          | Gracz            | `Player`         | A user of the app.                                                                                                                                                                    |
| Club            | Klub             | `Club`           | A place with courts where a player plays. A label only; no integration with the club's system. Basis of the available players list (D-001). The list is managed by the admin (D-018). |
| Admin           | Admin            | `role = admin`   | The project author; manages clubs, reports and accounts in the admin panel (D-018).                                                                                                   |
| Club suggestion | Zgłoszenie klubu | `ClubSuggestion` | A player's request to add a missing club; the admin creates the club or rejects the suggestion (D-018).                                                                               |

## Relationships

| Term (EN)               | UI (PL)                             | In code         | Definition                                                                                                                                                                                                      |
| ----------------------- | ----------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Friend                  | Znajomy                             | `Friendship`    | A mutual relationship created when a friend request is accepted. A friend is shown among available players regardless of club (D-012).                                                                          |
| Friend request          | Zaproszenie do znajomych            | `FriendRequest` | A request to become friends; requires the other party's acceptance.                                                                                                                                             |
| Followed player         | Obserwowany                         | `Follow`        | A one-way relationship, without the other party's consent. A followed player appears among the follower's available players when available. Visibility without the commitment of friendship.                    |
| Invite link _(working)_ | Zaproszenie do Pogramów _(robocze)_ | `Referral`      | A single-use link for a specific person, inviting them to create an account. Consumed at sign-up. Creates no relationship — at the end of sign-up the new player can send the inviter a friend request (D-014). |

## Profile

| Term (EN)             | UI (PL)                  | In code                                     | Definition                                                                            |
| --------------------- | ------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------- |
| Profile               | Profil                   | `Profile`                                   | Information about a player that helps others decide whether to invite them.           |
| Side                  | Pozycja                  | `preferredSide` (`left` / `right` / `both`) | Preferred side of the court.                                                          |
| Experience            | Staż                     | `experience`                                | How long the player has been playing padel, as a range (D-039).                       |
| Tournament experience | Doświadczenie turniejowe | `hasTournamentExperience`                   | Whether the player has ever taken part in tournaments (yes/no, D-039).                |
| Clip                  | Klip                     | `clip`                                      | A short video of the player's game, as proof of level instead of a number. After MVP. |

## The loop

| Term (EN)          | UI (PL)                 | In code                                                              | Definition                                                                                                                                                                                                                                                                                    |
| ------------------ | ----------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Availability       | Dostępność              | clubs + windows of a `Player`                                        | A player's declaration: the clubs they play at and the time windows when they are available. Windows apply to all of the player's clubs (D-036). Source data for searching.                                                                                                                   |
| Recurring window   | Okno cykliczne          | `RecurringWindow`                                                    | A repeating window, e.g. "Tuesdays 18:00–21:00" (D-013).                                                                                                                                                                                                                                      |
| One-off window     | Okno jednorazowe        | `OneOffWindow`                                                       | A window on a specific day, e.g. "Saturday 20.09, 10:00–14:00" (D-013).                                                                                                                                                                                                                       |
| Availability pause | Wstrzymanie dostępności | `Player.availabilityPausedUntil`                                     | The player does not appear among available players until the given date; windows stay saved (D-026).                                                                                                                                                                                          |
| Find a player      | Szukam gracza           | `PlayerSearch` (query parameters)                                    | The slot (day, hours) and club you are looking for a player for. Not a stored object — search criteria.                                                                                                                                                                                       |
| Available players  | Pasujący                | `MatchCandidates`                                                    | Players available at the given club and slot + available friends and followed players. The main screen.                                                                                                                                                                                       |
| Club players       | Gracze w klubie         | `ClubPlayers` (query)                                                | Players who declared the same clubs, without a time filter. For discovering players (D-025).                                                                                                                                                                                                  |
| Team complete      | Mam komplet             | `completeTeam` (mutation)                                            | The inviter's action: cancels pending game invitations for the same club and identical slot, with reason `slotFilled` (D-022, D-034, D-040).                                                                                                                                                  |
| Game invitation    | Zaproszenie do gry      | `Invitation`                                                         | A request sent to a specific player to play at a given slot (`slotStart`, `slotEnd`) and club. Statuses: `pending`, `accepted`, `declined`, `cancelled`, `expired`. In the UI "invitation" is enough when the context is clear.                                                               |
| Reschedule         | Zmień termin            | `rescheduleInvitation` (mutation), `Invitation.previousInvitationId` | The inviter's action: cancels the invitation with reason `rescheduled` and, in the same transaction, creates a new `pending` one with the new slot, linked to the previous one (D-035).                                                                                                       |
| Arranged game      | Umówiona gra            | `Invitation.status = accepted`                                       | An accepted invitation. Not a separate object — the slot leaves the invitee's availability (D-016).                                                                                                                                                                                           |
| Invitation thread  | Wątek zaproszenia       | `Invitation.messages` (`Message`)                                    | Messages between the inviter and the invitee within a game invitation. After a reschedule it includes messages from the whole invitation chain (`previousInvitationId`); new messages go to the current invitation. Read-only after the slot or once the invitation is closed (D-021, D-035). |
| Slot               | Termin                  | `slotStart`, `slotEnd`                                               | The day and hours of the game given in the invitation. When it ends, the rating starts immediately (D-033).                                                                                                                                                                                   |
| Post-game rating   | Po terminie             | `AttendanceCheck`                                                    | After the slot ends, the inviter rates the invitee's attendance and level, the invitee rates only the inviter's level (D-031). One record per rater; a rating can be cancelled.                                                                                                               |
| Game history       | Historia gier           | `GameHistory`                                                        | Who you played with and how often — derived from accepted invitations. Deliberately "history", not "achievements". Suggests whom to follow or add as a friend.                                                                                                                                |

## Attendance

| Term (EN)              | UI (PL)                | In code                       | Definition                                                                                                |
| ---------------------- | ---------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------- |
| Attendance _(working)_ | Rzetelność _(robocze)_ | `attendanceScore` _(working)_ | A score showing whether a player shows up for arranged games. Computed from "showed up / didn't" answers. |
| Level match            | Zgodność poziomu       | `levelMatch`                  | Whether the player's level was roughly consistent with what they declared. Not a skill rating.            |
| No-show                | Nieobecność            | `noShow`                      | The player did not show up for an arranged game.                                                          |

**Name collision:** Playtomic uses _reliability_ for the confidence of its level rating, not for attendance. Do not translate „rzetelność" as _reliability_ in communication. UI name candidates (PL): rzetelność, słowność, obecność, frekwencja.

## Safety and account

| Term (EN)          | UI (PL)            | In code                            | Definition                                                                                                                                               |
| ------------------ | ------------------ | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Block              | Blokada            | `Block`                            | A player blocks another; the blocked player is not told. The players do not see each other among available players and cannot invite each other (D-020). |
| Player report      | Zgłoszenie gracza  | `Report`                           | A report of inappropriate behaviour, sent to the admin panel (D-020).                                                                                    |
| No-show dispute    | Zgłoszenie pomyłki | `Report` (type `noShowDispute`)    | „To pomyłka" ("That's a mistake") after being marked as absent; the admin can void the rating (D-032).                                                   |
| Account suspension | Zawieszenie konta  | `Player.suspendedAt`               | A reversible account lock by the admin (D-020). Cancels invitations like account deletion (`accountClosed`, D-034).                                      |
| Account deletion   | Usunięcie konta    | `Player.deletedAt` + anonymisation | Personal data deleted; game history and ratings on other players' side stay, without identifying data (D-019).                                           |

## Words we avoid

| Avoid                                                     | Why                                                       | Use instead                                    |
| --------------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------- |
| rating, ranking, ELO, level (as a number)                 | We do not rate skill (D-004)                              | profile, level match                           |
| achievements, badges                                      | Deliberately out of scope                                 | game history                                   |
| booking, reservation                                      | We do not book courts (D-005)                             | game, slot                                     |
| match, line-up (as objects in the app)                    | We do not manage matches or line-ups (D-016)              | game invitation, arranged game, slot           |
| reliability                                               | Meaning collision with Playtomic                          | attendance / working name                      |
| "invitation" without a qualifier outside the game context | Three different invitations                               | game invitation / friend request / invite link |
| match (as a relationship)                                 | There is no swipe and no third relationship (D-025)       | followed player, friend                        |
| chat, conversation                                        | There is no chat, only the game invitation thread (D-021) | invitation thread, message                     |
| "report" without a qualifier                              | Two different reports                                     | club suggestion / player report                |
| "friend" for a followed player                            | Following is one-way and non-committal                    | followed player                                |
