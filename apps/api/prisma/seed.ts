import { hashPassword } from "better-auth/crypto";
import { config } from "dotenv";

import { createDb, type Db } from "../src/db.js";
import type {
  PlayerLevel,
  PreferredSide,
  Role,
  TournamentExperience,
} from "../src/generated/prisma/client.js";
import { CLUBS } from "./clubs.js";

config({ quiet: true });

export const DEV_PASSWORD = "pogramy-dev-password";

type ClubName = (typeof CLUBS)[number]["name"];

interface DevPlayer {
  email: string;
  displayName: string;
  role?: Role;
  preferredSide: PreferredSide;
  level: PlayerLevel;
  playingSince: Date;
  tournamentExperience: TournamentExperience;
  clubs: ClubName[];
  windows: { weekday: number; from: string; to: string }[];
}

const PLAYERS: DevPlayer[] = [
  {
    email: "admin@example.com",
    displayName: "Admin",
    role: "ADMIN",
    preferredSide: "BOTH",
    level: "A",
    playingSince: new Date("2018-04-01"),
    tournamentExperience: "REGULARLY",
    clubs: ["Gdynia Padel Club"],
    windows: [],
  },
  {
    email: "ola@example.com",
    displayName: "Ola",
    preferredSide: "LEFT",
    level: "C3_C2",
    playingSince: new Date("2024-05-01"),
    tournamentExperience: "NEVER",
    clubs: ["Gdynia Padel Club", "Baltic Padel Club"],
    windows: [
      { weekday: 2, from: "18:00", to: "21:00" },
      { weekday: 6, from: "09:00", to: "13:00" },
    ],
  },
  {
    email: "kuba@example.com",
    displayName: "Kuba",
    preferredSide: "RIGHT",
    level: "C1_B3",
    playingSince: new Date("2022-09-01"),
    tournamentExperience: "A_FEW_TIMES",
    clubs: ["Gdynia Padel Club", "Padbox Stadion"],
    windows: [
      { weekday: 2, from: "19:00", to: "22:00" },
      { weekday: 4, from: "18:00", to: "21:00" },
    ],
  },
  {
    email: "marta@example.com",
    displayName: "Marta",
    preferredSide: "BOTH",
    level: "D",
    playingSince: new Date("2026-03-01"),
    tournamentExperience: "NEVER",
    clubs: ["Padbox Stadion", "Kortownia"],
    windows: [{ weekday: 3, from: "07:00", to: "09:00" }],
  },
  {
    email: "tomek@example.com",
    displayName: "Tomek",
    preferredSide: "RIGHT",
    level: "B2_B1",
    playingSince: new Date("2019-06-01"),
    tournamentExperience: "REGULARLY",
    clubs: ["Kortownia", "Padel Park"],
    windows: [
      { weekday: 1, from: "20:00", to: "23:00" },
      { weekday: 7, from: "10:00", to: "14:00" },
    ],
  },
  {
    email: "ania@example.com",
    displayName: "Ania",
    preferredSide: "LEFT",
    level: "C1_B3",
    playingSince: new Date("2023-10-01"),
    tournamentExperience: "NEVER",
    clubs: ["Baltic Padel Club"],
    windows: [{ weekday: 2, from: "18:30", to: "20:30" }],
  },
  {
    email: "piotr@example.com",
    displayName: "Piotr",
    preferredSide: "LEFT",
    level: "B2_B1",
    playingSince: new Date("2021-05-01"),
    tournamentExperience: "A_FEW_TIMES",
    clubs: ["Loba Padel", "Toro Padel"],
    windows: [
      { weekday: 1, from: "18:00", to: "22:00" },
      { weekday: 5, from: "17:00", to: "20:00" },
    ],
  },
  {
    email: "zosia@example.com",
    displayName: "Zosia",
    preferredSide: "RIGHT",
    level: "C3_C2",
    playingSince: new Date("2025-03-01"),
    tournamentExperience: "A_FEW_TIMES",
    clubs: ["Loba Padel", "SanPadel"],
    windows: [{ weekday: 1, from: "19:00", to: "21:00" }],
  },
  {
    email: "bartek@example.com",
    displayName: "Bartek",
    preferredSide: "BOTH",
    level: "D",
    playingSince: new Date("2026-06-01"),
    tournamentExperience: "NEVER",
    clubs: ["Toro Padel"],
    windows: [{ weekday: 5, from: "18:00", to: "21:00" }],
  },
];

const FRIENDS: [string, string][] = [
  ["ola", "kuba"],
  ["ola", "marta"],
  ["kuba", "tomek"],
  ["piotr", "zosia"],
];
const FOLLOWS: [string, string][] = [
  ["ania", "ola"],
  ["bartek", "piotr"],
];
const PENDING_FRIEND_REQUESTS: [string, string][] = [["tomek", "marta"]];
const BLOCKS: [string, string][] = [["zosia", "bartek"]];

// D-081: a conversation per pair with [author, body, minutes ago], oldest first.
const CONVERSATIONS: { pair: [string, string]; messages: [string, string, number][] }[] = [
  {
    pair: ["ola", "kuba"],
    messages: [
      ["kuba", "Hej! Grasz we wtorki w Gdyni? Szukamy czwartego na stałe.", 2 * 24 * 60],
      ["kuba", "Poziom mamy podobny, C1/B3.", 2 * 24 * 60 - 1],
      ["ola", "Cześć! Brzmi dobrze, a o której zwykle gracie?", 2 * 24 * 60 - 20],
      ["kuba", "Najczęściej 19:00–20:30 w Gdynia Padel Club.", 2 * 24 * 60 - 25],
      ["kuba", "To widzimy się we wtorek o 19?", 30],
    ],
  },
  {
    pair: ["ola", "ania"],
    messages: [["ania", "Dzięki za grę, było super!", 24 * 60]],
  },
];

const required = (ids: Map<string, string>, key: string): string => {
  const id = ids.get(key);
  if (!id) {
    throw new Error(`Unknown seed reference: ${key}`);
  }
  return id;
};

const minutes = (time: string): number => {
  const [hours = 0, mins = 0] = time.split(":").map(Number);
  return hours * 60 + mins;
};

const nextSaturday = (): Date => {
  const today = new Date();
  const date = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  date.setUTCDate(date.getUTCDate() + ((6 - date.getUTCDay() + 7) % 7 || 7));
  return date;
};

const seedClubs = async (db: Db): Promise<Map<string, string>> => {
  const ids = new Map<string, string>();
  for (const club of CLUBS) {
    const { id } = await db.club.upsert({
      where: { name_city: { name: club.name, city: club.city } },
      update: { address: club.address },
      create: club,
    });
    ids.set(club.name, id);
  }
  return ids;
};

const seedPlayers = async (db: Db, clubIds: Map<string, string>): Promise<Map<string, string>> => {
  const password = await hashPassword(DEV_PASSWORD);
  const ids = new Map<string, string>();

  for (const { clubs, windows, ...profile } of PLAYERS) {
    const player = await db.player.upsert({
      where: { email: profile.email },
      update: {},
      create: {
        ...profile,
        emailVerified: true,
        termsAcceptedAt: new Date(),
        onboardedAt: new Date(),
      },
    });
    ids.set(profile.email.split("@")[0] ?? profile.email, player.id);

    await db.authIdentity.upsert({
      where: { provider_providerUserId: { provider: "credential", providerUserId: player.id } },
      update: { password },
      create: { playerId: player.id, provider: "credential", providerUserId: player.id, password },
    });

    await db.playerClub.deleteMany({ where: { playerId: player.id } });
    await db.playerClub.createMany({
      data: clubs.map((name) => ({ playerId: player.id, clubId: required(clubIds, name) })),
    });

    await db.recurringWindow.deleteMany({ where: { playerId: player.id } });
    await db.recurringWindow.createMany({
      data: windows.map((w) => ({
        playerId: player.id,
        weekday: w.weekday,
        startMinute: minutes(w.from),
        endMinute: minutes(w.to),
      })),
    });
  }
  return ids;
};

const seedRelationships = async (db: Db, ids: Map<string, string>): Promise<void> => {
  const id = (key: string) => required(ids, key);

  await db.friendship.createMany({
    data: FRIENDS.map(([a, b]) => {
      const [first, second] = [id(a), id(b)];
      return first < second
        ? { playerAId: first, playerBId: second }
        : { playerAId: second, playerBId: first };
    }),
    skipDuplicates: true,
  });
  await db.follow.createMany({
    data: FOLLOWS.map(([follower, followed]) => ({
      followerId: id(follower),
      followedId: id(followed),
    })),
    skipDuplicates: true,
  });
  await db.block.createMany({
    data: BLOCKS.map(([blocker, blocked]) => ({ blockerId: id(blocker), blockedId: id(blocked) })),
    skipDuplicates: true,
  });

  const seeded = [...ids.values()];
  await db.friendRequest.deleteMany({ where: { senderId: { in: seeded }, status: "PENDING" } });
  await db.friendRequest.createMany({
    data: PENDING_FRIEND_REQUESTS.map(([sender, receiver]) => ({
      senderId: id(sender),
      receiverId: id(receiver),
    })),
  });

  await db.oneOffWindow.deleteMany({ where: { playerId: id("marta") } });
  await db.oneOffWindow.create({
    data: {
      playerId: id("marta"),
      date: nextSaturday(),
      startMinute: minutes("10:00"),
      endMinute: minutes("12:00"),
    },
  });
};

const seedConversations = async (db: Db, ids: Map<string, string>): Promise<void> => {
  const id = (key: string) => required(ids, key);
  const seeded = [...ids.values()];
  await db.conversation.deleteMany({
    where: { playerLowId: { in: seeded }, playerHighId: { in: seeded } },
  });
  for (const { pair, messages } of CONVERSATIONS) {
    const [first, second] = pair.map(id);
    if (!first || !second) {
      continue;
    }
    const [playerLowId, playerHighId] = first < second ? [first, second] : [second, first];
    const at = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60_000);
    const newest = messages.at(-1)?.[2] ?? 0;
    await db.conversation.create({
      data: {
        playerLowId,
        playerHighId,
        lastActivityAt: at(newest),
        createdAt: at(messages[0]?.[2] ?? newest),
        messages: {
          create: messages.map(([author, body, minutesAgo]) => ({
            authorId: id(author),
            body,
            createdAt: at(minutesAgo),
          })),
        },
      },
    });
  }
};

const main = async (): Promise<void> => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The dev seed never runs in production");
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }

  const db = createDb(url);
  try {
    const clubIds = await seedClubs(db);
    const playerIds = await seedPlayers(db, clubIds);
    await seedRelationships(db, playerIds);
    await seedConversations(db, playerIds);
    console.log(
      `Seeded ${clubIds.size} clubs and ${playerIds.size} players (password: ${DEV_PASSWORD}).`,
    );
  } finally {
    await db.$disconnect();
  }
};

await main();
