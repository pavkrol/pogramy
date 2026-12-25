# Pogramy — domain model (conceptual)

Last updated: 2026-09-24. Draft. Sources: `glossary.md`, `use-cases.md`, `state-diagrams.md`, `decisions.md` (up to D-040).

Conceptual model: entities, attributes and relationships with cardinalities. It is not a database schema yet — types are indicative, and foreign keys and indexes will be defined in `schema.prisma`. Once `schema.prisma` exists, attributes live there and this document tracks entities, relationships and cardinalities.

Entity and field names match the code (see `glossary.md`). Enum values are written in camelCase here for readability; in `schema.prisma` and `schema.graphql` they are UPPER_SNAKE_CASE (`pending` → `PENDING`, `byInvitee` → `BY_INVITEE`).

Physical model: `apps/api/prisma/schema.prisma`. API contract: `packages/graphql-schema/schema.graphql`.

## Diagram

```mermaid
erDiagram
    Player ||--o{ AuthIdentity : "signs in with"
    Player ||--o{ PushDevice : "receives push on"
    Player ||--o{ PlayerClub : "declares"
    Club ||--o{ PlayerClub : "is declared in"
    Player ||--o{ RecurringWindow : "has recurring windows"
    Player ||--o{ OneOffWindow : "has one-off windows"
    Player ||--o{ ClubSuggestion : "suggests"
    Player ||--o{ ProfilePhoto : "uploads"
    Player ||--o{ ProfileDescription : "writes"
    ClubSuggestion }o--o| Club : "results in"

    Player ||--o{ FriendRequest : "sends"
    Player ||--o{ FriendRequest : "receives"
    Player ||--o{ Friendship : "is a party to"
    Player ||--o{ Follow : "follows"
    Player ||--o{ Follow : "is followed"
    Player ||--o{ Block : "blocks"
    Player ||--o{ Block : "is blocked"
    Player ||--o{ Referral : "creates link"

    Player ||--o{ Invitation : "invites"
    Player ||--o{ Invitation : "is invited"
    Club ||--o{ Invitation : "venue"
    Invitation |o--o| Invitation : "rescheduled as"
    Player ||--o{ Conversation : "takes part (2)"
    Conversation ||--o{ Message : "messages"
    Conversation ||--o{ Invitation : "shows (same pair)"
    Player ||--o{ Message : "writes"
    Invitation ||--o{ AttendanceCheck : "0..2 ratings"

    Player ||--o{ Report : "reports"
    Player ||--o{ Report : "is reported"
    Report }o--o| Conversation : "from conversation"
    Report }o--o| AttendanceCheck : "no-show dispute"
    Player ||--o{ AdminAction : "performs (admin)"
    Player ||--o{ Notification : "receives"
    Notification }o--o| Invitation : "about"
    Notification }o--o| Report : "about"

    Player {
        uuid id PK
        string email UK
        bool emailVerified
        datetime termsAcceptedAt "ACC-01"
        enum role "player | admin"
        string displayName
        string avatarUrl "optional"
        enum preferredSide "left | right | both"
        enum level "D | c3C2 | c1B3 | b2B1 | A, D-065"
        date playingSince "first day of the month, D-065"
        enum[] activities "match | training | tournament, optional, D-093"
        string bio "„Opis”, optional, at most 200 characters, D-102"
        boolean isDemo "the demo world, D-106"
        date availabilityPausedUntil "optional, D-026"
        enum[] disabledNotificationTypes "D-052"
        datetime onboardedAt "optional, D-024"
        datetime suspendedAt "optional, D-020"
        enum suspensionReason "optional, report categories, D-087"
        string suspensionDetails "optional, required for other"
        datetime noShowDisputesBlockedAt "optional, an admin turned off no-show disputes, D-092"
        datetime deletedAt "optional, anonymised D-019"
        datetime createdAt
    }
    AuthIdentity {
        uuid id PK
        string provider "credential | google | apple"
        string providerUserId
        string password "optional, credential only"
    }
    PushDevice {
        uuid id PK
        string expoPushToken UK
        enum platform "ios | android"
        datetime lastSeenAt
    }
    Club {
        uuid id PK
        string name
        string city
        string address "optional"
        bool active
    }
    PlayerClub {
        datetime createdAt
    }
    RecurringWindow {
        uuid id PK
        int weekday "1-7"
        time startTime
        time endTime
    }
    OneOffWindow {
        uuid id PK
        date date
        time startTime
        time endTime
    }
    ProfilePhoto {
        uuid id PK
        string key "storage prefix, null once its files are deleted, D-108"
        enum status "pending | inReview | approved | rejected, ContentStatus, D-105"
        enum checkDecision "allow | reject | review, optional"
        enum checkCategories "ContentCategory list"
        string checkReason "optional, admin only"
        int checkAttempts
        datetime checkDueAt "optional"
        enum rejectedCategory "optional"
        string rejectionMessage "optional, the admin's words for other, at most 300 characters"
        datetime reviewRequestedAt "optional"
        datetime createdAt
        datetime decidedAt "optional"
        datetime reviewedAt "optional"
    }
    PhotoFileRemoval {
        string key PK "files waiting to be deleted from storage, no link to a player, D-117"
        datetime createdAt
    }
    ProfileDescription {
        uuid id PK
        string text "at most 200 characters, D-102"
        enum status "pending | inReview | approved | rejected, ContentStatus, D-105"
        enum checkDecision "allow | reject | review, optional"
        enum checkCategories "ContentCategory list"
        string checkReason "optional, admin only"
        int checkAttempts
        datetime checkDueAt "optional"
        enum rejectedCategory "optional"
        string rejectionMessage "optional, the admin's words for other, at most 300 characters"
        datetime reviewRequestedAt "optional"
        datetime createdAt
        datetime decidedAt "optional"
    }
    ClubSuggestion {
        uuid id PK
        string name
        string city
        enum status "pending | accepted | rejected"
        datetime createdAt
        datetime resolvedAt "optional"
    }
    FriendRequest {
        uuid id PK
        enum status "pending | accepted | declined | cancelled"
        datetime createdAt
        datetime respondedAt "optional"
    }
    Friendship {
        datetime createdAt
    }
    Follow {
        datetime createdAt
    }
    Block {
        datetime createdAt
    }
    Referral {
        uuid id PK
        string token UK
        datetime createdAt
        datetime revokedAt "set when a new link replaces it, D-103"
    }
    Invitation {
        uuid id PK
        datetime slotStart
        datetime slotEnd
        enum status "pending | accepted | declined | cancelled | expired"
        enum reason "optional, see below"
        datetime createdAt
        datetime respondedAt "optional"
        datetime closedAt "optional, also set on expiry (D-080)"
        datetime seenAt "optional, D-078, D-079"
        string cancellationMessage "optional, D-079"
    }
    Conversation {
        uuid id PK
        uuid playerLowId FK "smaller id of the pair"
        uuid playerHighId FK "larger id of the pair"
        datetime lowLastReadAt "optional"
        datetime highLastReadAt "optional"
        datetime lastActivityAt
    }
    Message {
        uuid id PK
        string body "at most 1000 characters, null after the author's account is deleted"
        datetime createdAt
    }
    AttendanceCheck {
        uuid id PK
        enum kind "inviterRatesInvitee | inviteeRatesInviter"
        enum status "requested | submitted | expired | cancelled | voided"
        bool attended "optional, inviterRatesInvitee only"
        enum levelAssessment "optional: correct, shouldBeHigher, shouldBeLower"
        enum ratedLevel "optional, the rated player's level when rated; counts only while it is current, D-093"
        datetime requestedAt
        datetime remindedAt "optional"
        datetime submittedAt "optional"
        datetime absenceClosedAt "optional, the absent invitee closed the notice or disputed, D-092"
    }
    Notification {
        uuid id PK
        enum event "invitationReceived | invitationAccepted | invitationDeclined | invitationWithdrawn | gameCancelled | gameReminder | ratingRequest | markedAbsent | reportResolved | newMessage | friendRequestReceived | friendRequestAccepted | descriptionRejected | descriptionApproved | photoRejected | photoApproved, D-096, D-105"
        string dedupeKey UK "event + subject + recipient, D-044"
        datetime readAt "optional"
        datetime emailDueAt "optional, when the email is to go out"
        datetime emailSentAt "optional"
        int emailAttempts
        datetime createdAt "deleted after 30 days, D-048"
    }
    Report {
        uuid id PK
        enum type "abuse | noShowDispute"
        enum category "harassment | spam | fakeAccount | other, abuse only, D-086"
        string body "optional, at most 500 characters, required for other and for noShowDispute"
        enum status "open | confirmed | rejected, D-087"
        string adminNote "required when closed, D-087"
        string reporterMessage "optional, for the reporter's notification"
        datetime createdAt
        datetime resolvedAt "optional"
    }
    AdminAction {
        uuid id PK
        uuid adminId FK
        enum action "e.g. playerSuspended, reportResolved, conversationCopyViewed"
        uuid targetPlayerId "optional"
        uuid targetReportId "optional"
        uuid targetClubId "optional"
        json details "optional, e.g. the suspension reason"
        datetime createdAt
    }
    DemoEvent {
        uuid id PK
        uuid visitId "the demo session's id, no FK"
        enum kind "signIn, mutation"
        string operation "mutation only, its root field"
        string errorCode "optional, when it failed"
        datetime createdAt
    }
```

## Entities

### Account

| Entity               | What it is                                                                                                                                                                                                           | Cardinality and rules                                                                                                                                                                                                                                                                   |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Player`             | A player, including the admin (`role`). `termsAcceptedAt` records acceptance of the terms and privacy policy at sign-up; every sign-up method is shown together with the terms (ACC-01). Better Auth's user (D-045). | The row stays after account deletion: personal data is cleared and `deletedAt` is set, so other players' history and ratings keep their references (D-019).                                                                                                                             |
| `AuthIdentity`       | One way a player signs in: email + password (`credential`, holds the password hash), Google or Apple. Better Auth's account (D-045).                                                                                 | 0..n per player; (`provider`, `providerUserId`) is unique. Signing in with an existing email links the identity instead of creating a second player, but only when the email is verified on both sides (SR-AUTH-04). Magic link has no row: it signs in through `Player.email` (D-011). |
| `PushDevice`         | A device with an Expo Push token.                                                                                                                                                                                    | 0..n per player. No active device → email is the fallback channel.                                                                                                                                                                                                                      |
| `ProfileDescription` | A version of „Opis” on its way to the profile (D-105).                                                                                                                                                               | 0..n per player; at most one `pending` or `inReview` (partial unique index). `Player.bio` holds only the approved text. A newer version replaces the waiting or rejected one; decided versions are deleted after 30 days.                                                               |

Sessions, verification tokens (magic link, email verification, password reset) and rate-limit counters are Better Auth's implementation detail (D-045): they are in `schema.prisma` (`Session`, `Verification`, `RateLimit`) but outside the domain model.

### Clubs and availability

| Entity            | What it is                                             | Cardinality and rules                                                                                                                                                                                                                                              |
| ----------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Club`            | A club from the admin-managed list (D-018).            | `active = false` hides the club without deleting invitation history.                                                                                                                                                                                               |
| `PlayerClub`      | A declaration "I play at this club".                   | Player n–m club; the pair is unique. Onboarding requires at least one (D-024).                                                                                                                                                                                     |
| `RecurringWindow` | A recurring window, e.g. Tuesdays 18:00–21:00 (D-013). | 0..n per player. Applies to all of the player's clubs (D-036). Local time (Europe/Warsaw), so "Tuesday 18:00" does not shift with daylight saving time. 6:00–24:00 in 30-minute steps, at least an hour; windows on one day never overlap (merged on save, D-068). |
| `OneOffWindow`    | A window on a specific day (D-013).                    | 0..n per player. Applies to all of the player's clubs (D-036). Saved for today or later; same time rules as `RecurringWindow` (D-068).                                                                                                                             |
| `ClubSuggestion`  | A request to add a missing club (D-018).               | Submitted by 1 player; once accepted, points to 0..1 created club.                                                                                                                                                                                                 |

A player matches a search for a slot and a club when they declared that club (or are a friend or followed player, D-001) and one of their windows covers the slot. Availability is not split per club (D-036).

### Relationships between players

| Entity          | What it is                                                                       | Cardinality and rules                                                                                                  |
| --------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `FriendRequest` | A friend request.                                                                | From 1 player to 1 player; at most one pending per pair.                                                               |
| `Friendship`    | A friendship (mutual, D-012), created when a friend request is accepted (D-038). | Exactly 2 players; the pair is unique regardless of order.                                                             |
| `Follow`        | A follow (one-way, D-012).                                                       | Follower → followed; the pair is unique.                                                                               |
| `Block`         | A block (D-020).                                                                 | Blocker → blocked. Queries apply it in both directions, but it is stored one-way because only the blocker can unblock. |
| `Referral`      | A player's permanent invite link (D-103).                                        | Created by 1 player; one not revoked per player at a time.                                                             |

### Game loop

| Entity            | What it is                                                      | Cardinality and rules                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Invitation`      | A game invitation for a slot (`slotStart`–`slotEnd`) at a club. | Exactly 1 inviter, 1 invitee (different players), 1 club. The club is agreed between the players; the app does not book courts (D-005, D-036). Previous invitation 0..1 and next 0..1 — the reschedule chain (D-035). Statuses and reasons: `state-diagrams.md`.                                                                                                                                                              |
| `Conversation`    | A one-to-one conversation between two players (D-074).          | Exactly 2 players stored as `playerLowId` < `playerHighId` (CHECK), unique per pair; each side has its own `lastReadAt`. Created by the first message. Game invitations between the two show in it as entries, linked by the pair, not by an id (D-081). Read-only after a block (D-020, D-086) or after the other account was suspended or deleted; deleted with its messages after 12 months without a new message (D-081). |
| `Message`         | A message in a conversation (D-074).                            | Belongs to 1 conversation; the author is one of its two players. Plain text, at most 1000 characters, never edited. The body is deleted at once when the author deletes their account („Wiadomość usunięta”); otherwise it goes with the conversation (D-048, D-081).                                                                                                                                                         |
| `AttendanceCheck` | A post-game rating (D-031).                                     | 0..2 per invitation, at most one of each `kind`. Who rates whom follows from `kind` and the invitation's parties, so there are no separate links to a player. `attended` only for `inviterRatesInvitee`.                                                                                                                                                                                                                      |

`Invitation.reason`: `byInvitee`, `slotTaken` (for `declined`); `byInviter`, `byInvitee`, `slotFilled`, `rescheduled`, `blocked`, `accountClosed` (for `cancelled`).

`Invitation.blockedById`: only for `cancelled` with reason `blocked`: the party who blocked, so the other one sees `byInviter` or `byInvitee` (D-046; CHECK in SQL).

`Invitation.cancellationMessage`: optional plain text, at most 200 characters, only for `cancelled` with reason `byInviter` or `byInvitee` (CHECK in SQL); seen only by the two parties (D-079). Deleted together with the invitation (D-048).

`Invitation.seenAt`: when the party to notify of the last change saw it; every change clears it. Who that party is follows from the status and reason (`state-diagrams.md`, D-079).

`Player.disabledNotificationTypes`: the notification types the player turned off (`NotificationType`); empty means everything is on, so a new type starts on for everyone (D-052). `ratingRequest` and `markedAbsent` can never be in it (D-053; CHECK in SQL).

### Safety

| Entity        | What it is                                                          | Cardinality and rules                                                                                                                                                                                                                                                                |
| ------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Report`      | A player report or a no-show dispute (D-020, D-032).                | Submitted by 1 player, about 1 player. Optionally points to a conversation (report from a conversation, `conversationId`) or a rating (`noShowDispute`). A report from a conversation stores a copy of it at the time of the report; deleted 12 months after it is resolved (D-048). |
| `AdminAction` | An entry of the audit log (D-087).                                  | Written by 1 admin in the same transaction as the action; points to the player, report or club it concerns. Append-only; deleted after 2 years.                                                                                                                                      |
| `DemoEvent`   | A sign-in into the demo account or a mutation made from it (D-112). | Grouped into visits by `visitId`, the demo session's id. No foreign keys, so the demo reset leaves it; no IP address, browser or content; deleted after 30 days.                                                                                                                     |

## Derived values (not stored)

| Value                                              | Derived from                                                                                                                                                                                    |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Invitation phase (upcoming, in progress, finished) | `status = accepted` + slot + current time                                                                                                                                                       |
| Taken slot in the invitee's availability           | Accepted invitations subtracted from windows at search time; windows are never modified (D-016)                                                                                                 |
| Available players                                  | Windows + clubs + relationships − blocks − paused players − suspended and deleted accounts − taken slots                                                                                        |
| Attendance score (`attendanceScore`)               | `inviterRatesInvitee` ratings with status `submitted`                                                                                                                                           |
| Level on the profile („Poziom”)                    | `submitted` ratings of both kinds, aggregate only: the most frequent answer, a tie counts as correct (D-031, D-091)                                                                             |
| Game history                                       | Invitations with status `accepted` whose slot has ended (rescheduled ones are `cancelled`, so they drop out on their own)                                                                       |
| „Zwykle odwołuje z dużym wyprzedzeniem" (D-049)    | Invitations `cancelled` by the player (`byInviter` / `byInvitee`) that had been accepted (`respondedAt` set), slot in the last 90 days: at least 3, and most with `slotStart − closedAt` ≥ 12 h |
| Unread messages (D-081)                            | The other player's messages in a conversation newer than the viewer's `lastReadAt`                                                                                                              |
| Forgotten partner (D-051)                          | Last game of a pair from game history + overlapping windows of both players in the next 7 days − blocks − paused and closed accounts                                                            |

## Open

1. **Grouping clubs by area** (later) — `Club.city` holds the real locality, so clubs just outside a city (e.g. Pruszcz Gdański for Gdańsk, Piaseczno for Warszawa) do not show up under it. Candidates: an area (agglomeration) on `Club`, and approximate club coordinates to list clubs by distance from the city the player picks in a filter — not from the player's own location.
