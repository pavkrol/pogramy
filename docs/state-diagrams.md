# Pogramy — state diagrams

Last updated: 2026-09-24. Draft. Sources: `use-cases.md`, `decisions.md` (up to D-040).

## Game invitation (`Invitation`)

```mermaid
stateDiagram-v2
    direction LR
    state "pending" as pending
    state "accepted" as accepted
    state "finished (derived phase)" as played
    state "declined" as declined
    state "cancelled" as cancelled
    state "expired" as expired

    [*] --> pending : send (GAME-03)
    pending --> accepted : accept (GAME-04)
    pending --> declined : decline (GAME-05) / another accepted for this slot
    pending --> cancelled : cancel, team complete, reschedule, block, account closed or suspended
    pending --> expired : slot start passed (SYS-01)
    accepted --> cancelled : cancel or reschedule before start (GAME-06, GAME-14), block, account closed or suspended
    accepted --> played : slot ends
    played --> [*] : ratings (SYS-03)
    declined --> [*]
    cancelled --> [*]
    expired --> [*]
```

"Finished" is not a stored status. The database keeps `accepted`; the phase (upcoming, in progress, finished) is derived from the slot and the current time.

### Transitions

| From                  | To                                          | Event                                                           | Who                    | Conditions                                                                                                                                                                                                                                                                                                                    | Effects                                                                                                                                                                                                                                                                   |
| --------------------- | ------------------------------------------- | --------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| —                     | `pending`                                   | Send invitation                                                 | Inviter                | No block between the parties; slot starts in the future; no other pending invitation from the same inviter to the same player for an overlapping slot; the invitee has not declined (`byInvitee`) an invitation from this inviter for an overlapping slot (D-034). The slot may be outside the invitee's availability (D-034) | Push to the invitee; the invitation shows in their conversation (D-074)                                                                                                                                                                                                   |
| `pending`             | `accepted`                                  | Accept                                                          | Invitee                | Slot starts in the future; the invitee has no accepted invitation for an overlapping slot                                                                                                                                                                                                                                     | In one transaction: the slot leaves the invitee's availability, their other pending invitations for an overlapping slot → `declined` (`slotTaken`); push and email to the inviter (D-016, D-027)                                                                          |
| `pending`             | `declined` (`byInvitee`)                    | Decline                                                         | Invitee                | —                                                                                                                                                                                                                                                                                                                             | Push to the inviter. Includes "Decline all" when pausing availability (D-029)                                                                                                                                                                                             |
| `pending`             | `declined` (`slotTaken`)                    | The invitee accepted another invitation for an overlapping slot | System                 | —                                                                                                                                                                                                                                                                                                                             | Push to the inviter: "the player is already busy at that time" (D-027)                                                                                                                                                                                                    |
| `pending`             | `cancelled` (`byInviter`)                   | Cancel                                                          | Inviter                | Slot starts in the future                                                                                                                                                                                                                                                                                                     | Optional message (D-079); the invitee sees „Odwołane” in „Terminarz” until the slot starts; push to the invitee later                                                                                                                                                     |
| `pending`             | `cancelled` (`slotFilled`)                  | "Team complete — cancel the rest"                               | Inviter                | The inviter has an accepted invitation for the same club and identical slot, before it starts (D-040)                                                                                                                                                                                                                         | In one transaction for all of them; the invitee sees „Skład już pełny” in „Terminarz” until the slot starts; push to the invitee later (D-022, D-034, D-079)                                                                                                              |
| `pending`, `accepted` | `cancelled` (`rescheduled`) + new `pending` | "Reschedule"                                                    | Inviter                | Before the original slot starts; the new slot meets the sending conditions                                                                                                                                                                                                                                                    | In one transaction: new invitation with `previousInvitationId`; if the old one was accepted, the slot returns to the invitee's availability; a single "Time changed" push (D-035)                                                                                         |
| `pending`, `accepted` | `cancelled` (`blocked`)                     | Block                                                           | Either party           | —                                                                                                                                                                                                                                                                                                                             | The slot returns to the invitee's availability; push to the other party (inviter or invitee) about the cancellation, without revealing the block (D-020, D-037)                                                                                                           |
| `pending`, `accepted` | `cancelled` (`accountClosed`)               | Account deleted or suspended                                    | The party or the admin | —                                                                                                                                                                                                                                                                                                                             | If the invitee remains, the slot returns to their availability; push to the other party, inviter or invitee (D-019, D-034, D-037)                                                                                                                                         |
| `pending`             | `expired`                                   | Slot start passed without a response (SYS-01, D-080)            | Scheduler              | —                                                                                                                                                                                                                                                                                                                             | No notification                                                                                                                                                                                                                                                           |
| `accepted`            | `cancelled` (`byInviter` / `byInvitee`)     | Cancel                                                          | Either party           | Before the slot starts                                                                                                                                                                                                                                                                                                        | The slot returns to the invitee's availability; the other party sees „Odwołane” with the optional message in „Terminarz” (D-079), push later; no effect on attendance; no ratings (D-028); `slotStart` − `closedAt` feeds „Zwykle odwołuje z dużym wyprzedzeniem" (D-049) |
| `accepted`            | (finished)                                  | Slot ends                                                       | —                      | —                                                                                                                                                                                                                                                                                                                             | The scheduler immediately creates rating requests for both parties (SYS-03, D-033)                                                                                                                                                                                        |

Changing availability (removing a window or a club) does not change pending or accepted invitations; pausing is handled by D-029 (D-034).

Every transition clears `seenAt`; the party who did not make the change — the invitee for `pending`, `byInviter` and `slotFilled`, the inviter for `accepted` and `byInvitee` — sees it as „Nowe” until it is shown to them (D-078, D-079).

### Reasons

| Status      | Reason (`reason`)        | What the other party sees                                                                                                 |
| ----------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `declined`  | `byInvitee`              | Declined the invitation                                                                                                   |
| `declined`  | `slotTaken`              | Already busy at that time                                                                                                 |
| `cancelled` | `byInviter`, `byInvitee` | Invitation cancelled                                                                                                      |
| `cancelled` | `slotFilled`             | Team already complete                                                                                                     |
| `cancelled` | `rescheduled`            | Time changed (the new invitation is shown)                                                                                |
| `cancelled` | `blocked`                | Invitation cancelled (the block is not revealed; the API returns `byInviter` or `byInvitee` to the blocked player, D-046) |
| `cancelled` | `accountClosed`          | The player's account was closed (also on suspension)                                                                      |

### Conversation

An invitation has no thread of its own: it appears as an entry with its current status and no actions in the conversation between its two parties at the moment it was sent; the conversation does not depend on the invitation's state and stays open after the slot (D-074, D-081). After a reschedule both invitations of the chain show in the same conversation (D-035). Nobody can write after a block between the two (D-020) or after the other account was deleted (D-081). A conversation without a new message for 12 months is deleted (D-081).

## Post-game rating (`AttendanceCheck`)

Two kinds of ratings (D-031):

- **inviter → invitee:** attendance and, if they showed up, the level: correct, should be higher, should be lower (D-091),
- **invitee → inviter:** the level only.

```mermaid
stateDiagram-v2
    direction LR
    state "requested" as requested
    state "submitted" as submitted
    state "expired" as expired
    state "cancelled" as cancelled
    state "voided" as voided

    [*] --> requested : slot ends (SYS-03)
    requested --> submitted : rating submitted (GAME-10, GAME-12)
    requested --> expired : no rating within 7 days
    requested --> cancelled : rater marked as absent
    submitted --> cancelled : rater marked as absent
    cancelled --> submitted : admin voids the no-show
    submitted --> voided : admin accepts the dispute (D-032)
    submitted --> [*]
    expired --> [*]
    voided --> [*]
```

| From                     | To          | Event                                              | Applies to                         | Effects                                                                                       |
| ------------------------ | ----------- | -------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------- |
| —                        | `requested` | Slot ends, immediately, at any time of day (D-033) | Both ratings                       | Start tile and game card; one push reminder later (D-091)                                     |
| `requested`              | `submitted` | Rating submitted                                   | Both ratings                       | Counts towards the rated player's aggregate                                                   |
| `requested`              | `expired`   | No rating within 7 days (D-091)                    | Both ratings                       | Does not count                                                                                |
| `requested`, `submitted` | `cancelled` | The inviter marked the invitee as absent           | Invitee → inviter rating only      | Does not count; a submitted rating is not deleted (D-031)                                     |
| `cancelled`              | `submitted` | The admin voids the no-show rating                 | Only a previously submitted rating | Counts towards the aggregate again. An unsubmitted rating does not come back as a new request |
| `submitted`              | `voided`    | The admin accepts "That's a mistake"               | The rating with the no-show only   | Does not count; the invitee → inviter rating returns to `submitted`                           |

Marking a player as absent shows them the „Nieobecność na meczu” tile on Start, where they can dispute it within 7 days; „Unieważnij ocenę” in the admin panel moves the rating to `voided` (D-032, D-092). A push comes with notifications.

## Profile description (`ProfileDescription`)

D-105. A new „Opis” waits for the model; others see the last approved text (`Player.bio`) until then.

```mermaid
stateDiagram-v2
    [*] --> pending: player saves a new text
    pending --> approved: model allows
    pending --> rejected: model rejects
    pending --> inReview: model unsure, or 3 failed checks
    rejected --> inReview: owner asks for a review (once)
    inReview --> approved: admin approves
    inReview --> rejected: admin rejects
    rejected --> approved: admin overturns (30 days)
    approved --> rejected: admin overturns (30 days)
    pending --> [*]: replaced by a newer text
    inReview --> [*]: replaced by a newer text
    rejected --> [*]: replaced, or after 30 days
    approved --> [*]: after 30 days (the text stays in Player.bio)
```

- `approved` copies the text to `Player.bio`; a rejection of the shown text clears it.
- An error leaves the version `pending` and asks again after 1 and 5 minutes; it is never approved on an error.
- The demo world never reaches `inReview`: it stays `pending` until the nightly reset (SR-PRIV-18).

## Open

1. **When the rating reminder is sent** before the request expires (D-033).
