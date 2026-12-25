import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { warsawDate } from "@pogramy/validation";
import { hashPassword } from "better-auth/crypto";

import type { Db } from "../db.js";
import type {
  Activity,
  InvitationReason,
  InvitationStatus,
  NotificationEvent,
  PlayerLevel,
  PreferredSide,
  Prisma,
} from "../generated/prisma/client.js";
import { putDemoPhoto, queuePhotoFileRemoval, removePhotoFiles } from "../photos/service.js";
import type { Storage } from "../storage/storage.js";
import { warsawInstant } from "../time.js";
import { DEMO_EMAIL_DOMAIN } from "./constants.js";

type Tx = Prisma.TransactionClient;

// D-106: the demo world, rebuilt every night. Days count from the day of the reset, so every
// visitor sees the same situations: a game tomorrow, a game to rate from yesterday, and so on.
// A new feature adds its data here in the same change (CLAUDE.md).

const DEMO_CLUBS = ["Interpadel", "Loba Padel", "Toro Padel"] as const;
type DemoClub = (typeof DEMO_CLUBS)[number];

interface DemoPlayer {
  key: string;
  displayName: string;
  level: PlayerLevel;
  preferredSide: PreferredSide;
  playingSince: string;
  activities: Activity[];
  bio?: string;
  clubs: DemoClub[];
  // ISO weekday (1 = Monday), "HH:MM"
  windows: [number, string, string][];
}

export const DEMO_ACCOUNT_KEY = "demo";

const PLAYERS: DemoPlayer[] = [
  {
    key: DEMO_ACCOUNT_KEY,
    displayName: "Alex",
    level: "C1_B3",
    preferredSide: "BOTH",
    playingSince: "2023-04-01",
    activities: ["MATCH", "TRAINING"],
    bio: "Gram po pracy i w weekendy. Szukam stałej ekipy na wtorki albo czwartki.",
    clubs: ["Interpadel", "Loba Padel"],
    windows: [
      [2, "18:00", "21:00"],
      [4, "18:00", "21:00"],
      [6, "09:00", "13:00"],
    ],
  },
  {
    key: "marta",
    displayName: "Marta",
    level: "C1_B3",
    preferredSide: "RIGHT",
    playingSince: "2021-09-01",
    activities: ["MATCH", "TOURNAMENT"],
    bio: "Lubię szybką grę przy siatce. Gram turnieje C w Warszawie.",
    clubs: ["Interpadel", "Loba Padel"],
    windows: [
      [2, "18:00", "21:00"],
      [6, "09:00", "12:00"],
    ],
  },
  {
    key: "kuba",
    displayName: "Kuba",
    level: "B2_B1",
    preferredSide: "LEFT",
    playingSince: "2020-03-01",
    activities: ["MATCH", "TRAINING"],
    clubs: ["Interpadel"],
    windows: [
      [2, "19:00", "22:00"],
      [4, "18:00", "21:00"],
    ],
  },
  {
    key: "ania",
    displayName: "Ania",
    level: "C3_C2",
    preferredSide: "BOTH",
    playingSince: "2024-02-01",
    activities: ["MATCH"],
    bio: "Gram dla przyjemności, najchętniej w sobotę rano.",
    clubs: ["Loba Padel"],
    windows: [
      [4, "18:00", "20:00"],
      [6, "10:00", "13:00"],
    ],
  },
  {
    key: "tomek",
    displayName: "Tomek",
    level: "C1_B3",
    preferredSide: "LEFT",
    playingSince: "2022-06-01",
    activities: ["MATCH", "TRAINING"],
    clubs: ["Toro Padel", "Interpadel"],
    windows: [
      [1, "18:00", "21:00"],
      [6, "09:00", "13:00"],
    ],
  },
  {
    key: "zosia",
    displayName: "Zosia",
    level: "D",
    preferredSide: "RIGHT",
    playingSince: "2025-05-01",
    activities: ["TRAINING"],
    bio: "Dopiero zaczynam, chętnie na wspólne treningi.",
    clubs: ["Loba Padel"],
    windows: [
      [3, "17:00", "20:00"],
      [6, "09:00", "11:00"],
    ],
  },
  {
    key: "bartek",
    displayName: "Bartek",
    level: "A",
    preferredSide: "BOTH",
    playingSince: "2016-01-01",
    activities: ["MATCH", "TOURNAMENT"],
    clubs: ["Interpadel", "Toro Padel"],
    windows: [
      [2, "20:00", "22:00"],
      [7, "10:00", "14:00"],
    ],
  },
  {
    key: "iga",
    displayName: "Iga",
    level: "C3_C2",
    preferredSide: "LEFT",
    playingSince: "2023-10-01",
    activities: ["MATCH", "TRAINING"],
    clubs: ["Interpadel", "Loba Padel"],
    windows: [
      [4, "18:00", "21:00"],
      [6, "09:00", "13:00"],
    ],
  },
];

const FRIENDS: [string, string][] = [
  [DEMO_ACCOUNT_KEY, "kuba"],
  [DEMO_ACCOUNT_KEY, "ania"],
  ["kuba", "marta"],
];
const FOLLOWS: [string, string][] = [
  [DEMO_ACCOUNT_KEY, "bartek"],
  ["tomek", DEMO_ACCOUNT_KEY],
];
const FRIEND_REQUESTS: [string, string][] = [
  ["iga", DEMO_ACCOUNT_KEY],
  [DEMO_ACCOUNT_KEY, "zosia"],
];

interface DemoInvitation {
  key: string;
  inviter: string;
  invitee: string;
  club: DemoClub;
  day: number;
  from: string;
  to: string;
  status: InvitationStatus;
  reason?: InvitationReason;
  cancellationMessage?: string;
  isSeen?: boolean;
  // Past games: the ratings both players gave; `attended: false` makes the invitee absent.
  ratings?: { attended: boolean; inviteeLevel?: "CORRECT"; inviterLevel?: "CORRECT" };
  // A past game whose rating the demo account still has to give.
  isRatingRequested?: boolean;
}

const INVITATIONS: DemoInvitation[] = [
  {
    key: "received",
    inviter: "marta",
    invitee: DEMO_ACCOUNT_KEY,
    club: "Interpadel",
    day: 1,
    from: "19:00",
    to: "20:30",
    status: "PENDING",
  },
  {
    key: "sent",
    inviter: DEMO_ACCOUNT_KEY,
    invitee: "tomek",
    club: "Toro Padel",
    day: 2,
    from: "18:00",
    to: "19:30",
    status: "PENDING",
  },
  {
    key: "game",
    inviter: DEMO_ACCOUNT_KEY,
    invitee: "kuba",
    club: "Interpadel",
    day: 3,
    from: "18:30",
    to: "20:00",
    status: "ACCEPTED",
    isSeen: true,
  },
  {
    key: "teamPending",
    inviter: DEMO_ACCOUNT_KEY,
    invitee: "ania",
    club: "Interpadel",
    day: 3,
    from: "18:30",
    to: "20:00",
    status: "PENDING",
  },
  {
    key: "invitedGame",
    inviter: "bartek",
    invitee: DEMO_ACCOUNT_KEY,
    club: "Interpadel",
    day: 5,
    from: "10:00",
    to: "11:30",
    status: "ACCEPTED",
    isSeen: true,
  },
  {
    key: "cancelled",
    inviter: DEMO_ACCOUNT_KEY,
    invitee: "iga",
    club: "Loba Padel",
    day: 4,
    from: "18:00",
    to: "19:30",
    status: "CANCELLED",
    reason: "BY_INVITEE",
    cancellationMessage: "Przepraszam, wypadła mi praca. Może w przyszłym tygodniu?",
  },
  {
    key: "toRate",
    inviter: DEMO_ACCOUNT_KEY,
    invitee: "tomek",
    club: "Toro Padel",
    day: -1,
    from: "18:00",
    to: "19:30",
    status: "ACCEPTED",
    isSeen: true,
    isRatingRequested: true,
  },
  {
    key: "absent",
    inviter: "iga",
    invitee: DEMO_ACCOUNT_KEY,
    club: "Interpadel",
    day: -2,
    from: "19:00",
    to: "20:30",
    status: "ACCEPTED",
    isSeen: true,
    ratings: { attended: false, inviterLevel: "CORRECT" },
  },
  {
    key: "history1",
    inviter: DEMO_ACCOUNT_KEY,
    invitee: "kuba",
    club: "Interpadel",
    day: -8,
    from: "18:00",
    to: "19:30",
    status: "ACCEPTED",
    isSeen: true,
    ratings: { attended: true, inviteeLevel: "CORRECT", inviterLevel: "CORRECT" },
  },
  {
    key: "history2",
    inviter: "kuba",
    invitee: DEMO_ACCOUNT_KEY,
    club: "Interpadel",
    day: -15,
    from: "19:00",
    to: "20:30",
    status: "ACCEPTED",
    isSeen: true,
    ratings: { attended: true, inviteeLevel: "CORRECT", inviterLevel: "CORRECT" },
  },
  {
    key: "history3",
    inviter: "marta",
    invitee: DEMO_ACCOUNT_KEY,
    club: "Loba Padel",
    day: -22,
    from: "18:00",
    to: "19:30",
    status: "ACCEPTED",
    isSeen: true,
    ratings: { attended: true, inviteeLevel: "CORRECT", inviterLevel: "CORRECT" },
  },
  {
    key: "history4",
    inviter: DEMO_ACCOUNT_KEY,
    invitee: "ania",
    club: "Loba Padel",
    day: -29,
    from: "10:00",
    to: "11:30",
    status: "ACCEPTED",
    isSeen: true,
    ratings: { attended: true, inviteeLevel: "CORRECT", inviterLevel: "CORRECT" },
  },
];

// [author, body, minutes ago]
const CONVERSATIONS: { with: string; isUnread?: boolean; messages: [string, string, number][] }[] =
  [
    {
      with: "kuba",
      messages: [
        ["kuba", "Hej! Gramy w tym tygodniu?", 2 * 24 * 60],
        [DEMO_ACCOUNT_KEY, "Jasne, wysłałem Ci zaproszenie na czwartek.", 2 * 24 * 60 - 30],
        ["kuba", "Przyjęte, do zobaczenia na Interpadel!", 24 * 60],
      ],
    },
    {
      with: "marta",
      isUnread: true,
      messages: [
        ["marta", "Cześć! Brakuje nam czwartej osoby na jutro wieczorem, dołączysz?", 90],
        ["marta", "Zaproszenie już czeka w aplikacji.", 85],
      ],
    },
    {
      with: "ania",
      messages: [
        [DEMO_ACCOUNT_KEY, "Dzięki za sobotnią grę!", 5 * 24 * 60],
        ["ania", "Ja też dziękuję, powtórzmy niedługo.", 5 * 24 * 60 - 20],
      ],
    },
  ];

// [event, actor, invitation key or null, minutes ago, read]
const NOTIFICATIONS: [NotificationEvent, string, string | null, number, boolean][] = [
  ["INVITATION_RECEIVED", "marta", "received", 80, false],
  ["FRIEND_REQUEST_RECEIVED", "iga", null, 3 * 60, false],
  ["GAME_CANCELLED", "iga", "cancelled", 5 * 60, false],
  ["RATING_REQUEST", "tomek", "toRate", 12 * 60, false],
  ["MARKED_ABSENT", "iga", "absent", 24 * 60, true],
  ["INVITATION_ACCEPTED", "kuba", "game", 26 * 60, true],
];

// Animal illustrations from packages/assets, one per player (D-108).
const ASSETS = join(import.meta.dirname, "../../../../packages/assets/images");
const photoKeyOf = (player: DemoPlayer) => `demo/${player.displayName.toLowerCase()}`;

const putDemoPhotos = async (storage: Storage) => {
  for (const player of PLAYERS) {
    const svg = await readFile(join(ASSETS, `avatar-${player.displayName.toLowerCase()}.svg`));
    await putDemoPhoto(storage, photoKeyOf(player), svg);
  }
};

const minuteOf = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const emailOf = (key: string) => `${key}@${DEMO_EMAIL_DOMAIN}`;

const shiftedDate = (today: string, days: number) => {
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

// Returns the storage keys of photos visitors uploaded, to remove after the transaction.
const clearWorld = async (tx: Tx, ids: string[]) => {
  const involving = { OR: [{ inviterId: { in: ids } }, { inviteeId: { in: ids } }] };
  const conversations = { OR: [{ playerLowId: { in: ids } }, { playerHighId: { in: ids } }] };
  await tx.session.deleteMany({ where: { playerId: { in: ids } } });
  await tx.notification.deleteMany({
    where: { OR: [{ recipientId: { in: ids } }, { actorId: { in: ids } }] },
  });
  await tx.report.deleteMany({
    where: { OR: [{ reporterId: { in: ids } }, { reportedId: { in: ids } }] },
  });
  await tx.attendanceCheck.deleteMany({ where: { invitation: involving } });
  await tx.invitation.updateMany({ where: involving, data: { previousInvitationId: null } });
  await tx.invitation.deleteMany({ where: involving });
  await tx.conversation.deleteMany({ where: conversations });
  await tx.friendship.deleteMany({
    where: { OR: [{ playerAId: { in: ids } }, { playerBId: { in: ids } }] },
  });
  await tx.follow.deleteMany({
    where: { OR: [{ followerId: { in: ids } }, { followedId: { in: ids } }] },
  });
  await tx.friendRequest.deleteMany({
    where: { OR: [{ senderId: { in: ids } }, { receiverId: { in: ids } }] },
  });
  await tx.block.deleteMany({
    where: { OR: [{ blockerId: { in: ids } }, { blockedId: { in: ids } }] },
  });
  await tx.referral.deleteMany({ where: { creatorId: { in: ids } } });
  await tx.oneOffWindow.deleteMany({ where: { playerId: { in: ids } } });
  await tx.recurringWindow.deleteMany({ where: { playerId: { in: ids } } });
  await tx.playerClub.deleteMany({ where: { playerId: { in: ids } } });
  await tx.profileDescription.deleteMany({ where: { playerId: { in: ids } } });
  const photos = await tx.profilePhoto.findMany({ where: { playerId: { in: ids } } });
  await tx.profilePhoto.deleteMany({ where: { playerId: { in: ids } } });
  const keys = photos.map((photo) => photo.key).filter((key) => !key?.startsWith("demo/"));
  await queuePhotoFileRemoval(tx, keys);
  return keys;
};

const upsertPlayers = async (tx: Tx, password: string, now: Date) => {
  const ids = new Map<string, string>();
  for (const { key, clubs: _clubs, windows: _windows, playingSince, bio, ...profile } of PLAYERS) {
    const data = {
      ...profile,
      bio: bio ?? null,
      playingSince: new Date(`${playingSince}T00:00:00Z`),
      isDemo: true,
      emailVerified: true,
      onboardedAt: now,
      suspendedAt: null,
      deletedAt: null,
      availabilityPausedUntil: null,
      disabledNotificationTypes: [],
      noShowDisputesBlockedAt: null,
    };
    const player = await tx.player.upsert({
      where: { email: emailOf(key) },
      update: data,
      create: { ...data, email: emailOf(key), termsAcceptedAt: now },
    });
    ids.set(key, player.id);
  }
  const accountId = ids.get(DEMO_ACCOUNT_KEY) ?? "";
  // Only the demo account signs in, and only through the API (D-106).
  await tx.authIdentity.deleteMany({ where: { playerId: { in: [...ids.values()] } } });
  await tx.authIdentity.create({
    data: { playerId: accountId, provider: "credential", providerUserId: accountId, password },
  });
  return ids;
};

// D-106: removes everything the demo world did and builds it again for today.
export const resetDemoWorld = async (
  db: Db,
  storage: Storage,
  demoPassword: string,
  now = new Date(),
) => {
  const password = await hashPassword(demoPassword);
  await putDemoPhotos(storage);
  const today = warsawDate(now);
  const clubs = await db.club.findMany({ where: { name: { in: [...DEMO_CLUBS] }, active: true } });
  const clubId = (name: DemoClub) => {
    const club = clubs.find((item) => item.name === name);
    if (!club) {
      throw new Error(`Demo club missing: ${name}`);
    }
    return club.id;
  };

  const uploadedKeys = await db.$transaction(
    async (tx) => {
      const existing = await tx.player.findMany({ where: { isDemo: true }, select: { id: true } });
      const visitorPhotoKeys = await clearWorld(
        tx,
        existing.map((player) => player.id),
      );
      const ids = await upsertPlayers(tx, password, now);
      const id = (key: string) => ids.get(key) ?? "";
      const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000);

      await tx.profilePhoto.createMany({
        data: PLAYERS.map((player) => ({
          playerId: id(player.key),
          key: photoKeyOf(player),
          status: "APPROVED" as const,
          reviewedAt: now,
        })),
      });
      for (const player of PLAYERS) {
        await tx.playerClub.createMany({
          data: player.clubs.map((club) => ({ playerId: id(player.key), clubId: clubId(club) })),
        });
        await tx.recurringWindow.createMany({
          data: player.windows.map(([weekday, from, to]) => ({
            playerId: id(player.key),
            weekday,
            startMinute: minuteOf(from),
            endMinute: minuteOf(to),
          })),
        });
      }
      await tx.oneOffWindow.create({
        data: {
          playerId: id(DEMO_ACCOUNT_KEY),
          date: new Date(`${shiftedDate(today, 6)}T00:00:00Z`),
          startMinute: minuteOf("17:00"),
          endMinute: minuteOf("20:00"),
        },
      });

      await tx.friendship.createMany({
        data: FRIENDS.map(([a, b]) => {
          const [first, second] = [id(a), id(b)].sort();
          return { playerAId: first ?? "", playerBId: second ?? "" };
        }),
      });
      await tx.follow.createMany({
        data: FOLLOWS.map(([follower, followed]) => ({
          followerId: id(follower),
          followedId: id(followed),
        })),
      });
      const requests = new Map<string, string>();
      for (const [sender, receiver] of FRIEND_REQUESTS) {
        const request = await tx.friendRequest.create({
          data: { senderId: id(sender), receiverId: id(receiver), createdAt: minutesAgo(3 * 60) },
        });
        requests.set(sender, request.id);
      }

      const invitations = new Map<string, string>();
      for (const invitation of INVITATIONS) {
        const date = shiftedDate(today, invitation.day);
        const slotEnd = warsawInstant(date, minuteOf(invitation.to));
        const isAccepted = invitation.status === "ACCEPTED" || invitation.reason === "BY_INVITEE";
        const created = await tx.invitation.create({
          data: {
            inviterId: id(invitation.inviter),
            inviteeId: id(invitation.invitee),
            clubId: clubId(invitation.club),
            slotStart: warsawInstant(date, minuteOf(invitation.from)),
            slotEnd,
            status: invitation.status,
            reason: invitation.reason ?? null,
            cancellationMessage: invitation.cancellationMessage ?? null,
            respondedAt: isAccepted ? minutesAgo(26 * 60) : null,
            closedAt: invitation.status === "CANCELLED" ? minutesAgo(5 * 60) : null,
            seenAt: invitation.isSeen ? now : null,
            createdAt: minutesAgo(2 * 24 * 60),
          },
        });
        invitations.set(invitation.key, created.id);
        const invitee = PLAYERS.find((player) => player.key === invitation.invitee);
        const inviter = PLAYERS.find((player) => player.key === invitation.inviter);
        if (invitation.isRatingRequested) {
          await tx.attendanceCheck.create({
            data: { invitationId: created.id, kind: "INVITER_RATES_INVITEE", requestedAt: slotEnd },
          });
        }
        if (invitation.ratings) {
          const submittedAt = new Date(slotEnd.getTime() + 60 * 60_000);
          await tx.attendanceCheck.create({
            data: {
              invitationId: created.id,
              kind: "INVITER_RATES_INVITEE",
              status: "SUBMITTED",
              attended: invitation.ratings.attended,
              levelAssessment: invitation.ratings.attended
                ? (invitation.ratings.inviteeLevel ?? null)
                : null,
              ratedLevel: invitee?.level ?? null,
              requestedAt: slotEnd,
              submittedAt,
            },
          });
          if (invitation.ratings.attended) {
            await tx.attendanceCheck.create({
              data: {
                invitationId: created.id,
                kind: "INVITEE_RATES_INVITER",
                status: "SUBMITTED",
                levelAssessment: invitation.ratings.inviterLevel ?? null,
                ratedLevel: inviter?.level ?? null,
                requestedAt: slotEnd,
                submittedAt,
              },
            });
          }
        }
      }

      for (const conversation of CONVERSATIONS) {
        const [low, high] = [id(DEMO_ACCOUNT_KEY), id(conversation.with)].sort();
        const isDemoLow = low === id(DEMO_ACCOUNT_KEY);
        const newest = conversation.messages.at(-1)?.[2] ?? 0;
        const readAt = conversation.isUnread ? null : now;
        await tx.conversation.create({
          data: {
            playerLowId: low ?? "",
            playerHighId: high ?? "",
            lowLastReadAt: isDemoLow ? readAt : now,
            highLastReadAt: isDemoLow ? now : readAt,
            lastActivityAt: minutesAgo(newest),
            createdAt: minutesAgo(conversation.messages[0]?.[2] ?? newest),
            messages: {
              create: conversation.messages.map(([author, body, ago]) => ({
                authorId: id(author),
                body,
                createdAt: minutesAgo(ago),
              })),
            },
          },
        });
      }

      await tx.notification.createMany({
        data: NOTIFICATIONS.map(([event, actor, invitation, ago, isRead], index) => ({
          recipientId: id(DEMO_ACCOUNT_KEY),
          actorId: id(actor),
          event,
          invitationId: invitation ? (invitations.get(invitation) ?? null) : null,
          dedupeKey: `demo:${today}:${index}`,
          readAt: isRead ? now : null,
          createdAt: minutesAgo(ago),
        })),
      });
      return visitorPhotoKeys;
    },
    { timeout: 60_000 },
  );
  await removePhotoFiles(db, storage, uploadedKeys);
};
