import {
  type SaveOneOffWindowInput,
  type SaveRecurringWindowsInput,
  warsawDate,
} from "@pogramy/validation";

import { ensureActiveClubs, playerClubs } from "../clubs/service.js";
import type { Db, Tx } from "../db.js";
import { DomainError } from "../graphql/errors.js";
import { absorb } from "./merge.js";

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);

const asInterval = (window: { id: string; startMinute: number; endMinute: number }) => ({
  id: window.id,
  start: window.startMinute,
  end: window.endMinute,
});

export const loadAvailability = async (db: Db, playerId: string) => {
  const [player, clubs, recurringWindows, oneOffWindows] = await Promise.all([
    db.player.findUniqueOrThrow({
      where: { id: playerId },
      select: { availabilityPausedUntil: true },
    }),
    playerClubs(db, playerId),
    db.recurringWindow.findMany({
      where: { playerId },
      orderBy: [{ weekday: "asc" }, { startMinute: "asc" }],
    }),
    db.oneOffWindow.findMany({
      where: { playerId, date: { gte: toDate(warsawDate()) } },
      orderBy: [{ date: "asc" }, { startMinute: "asc" }],
    }),
  ]);
  return {
    clubs,
    recurringWindows,
    oneOffWindows,
    pausedUntil: player.availabilityPausedUntil?.toISOString().slice(0, 10) ?? null,
  };
};

// The row lock serialises one player's changes, so concurrent saves cannot leave overlapping windows.
const lockOnboardedPlayer = async (tx: Tx, playerId: string) => {
  const rows = await tx.$queryRaw<{ onboarded_at: Date | null }[]>`
    SELECT onboarded_at FROM players WHERE id = ${playerId}::uuid FOR UPDATE`;
  if (!rows[0]?.onboarded_at) {
    throw new DomainError("ONBOARDING_REQUIRED");
  }
};

// Another player's window id behaves like an unknown one (SR-AUTHZ-06).
const deleteOwnRecurring = async (tx: Tx, playerId: string, ids: string[]) => {
  const unique = [...new Set(ids)];
  if (unique.length === 0) {
    return;
  }
  const { count } = await tx.recurringWindow.deleteMany({
    where: { id: { in: unique }, playerId },
  });
  if (count !== unique.length) {
    throw new DomainError("NOT_FOUND");
  }
};

const deleteOwnOneOff = async (tx: Tx, playerId: string, id: string) => {
  const { count } = await tx.oneOffWindow.deleteMany({ where: { id, playerId } });
  if (count === 0) {
    throw new DomainError("NOT_FOUND");
  }
};

// AVL-03, D-068
export const saveRecurringWindows = async (
  db: Db,
  playerId: string,
  input: SaveRecurringWindowsInput,
) => {
  await db.$transaction(async (tx) => {
    await lockOnboardedPlayer(tx, playerId);
    await deleteOwnRecurring(tx, playerId, input.replaceWindowIds ?? []);
    for (const weekday of input.weekdays) {
      const existing = await tx.recurringWindow.findMany({ where: { playerId, weekday } });
      const { absorbed, merged } = absorb(existing.map(asInterval), input);
      await tx.recurringWindow.deleteMany({ where: { id: { in: absorbed.map((w) => w.id) } } });
      await tx.recurringWindow.create({
        data: { playerId, weekday, startMinute: merged.start, endMinute: merged.end },
      });
    }
  });
  return loadAvailability(db, playerId);
};

export const deleteRecurringWindows = async (db: Db, playerId: string, ids: string[]) => {
  await db.$transaction(async (tx) => {
    await lockOnboardedPlayer(tx, playerId);
    await deleteOwnRecurring(tx, playerId, ids);
  });
  return loadAvailability(db, playerId);
};

// AVL-04, D-068
export const saveOneOffWindow = async (db: Db, playerId: string, input: SaveOneOffWindowInput) => {
  await db.$transaction(async (tx) => {
    await lockOnboardedPlayer(tx, playerId);
    if (input.replaceWindowId) {
      await deleteOwnOneOff(tx, playerId, input.replaceWindowId);
    }
    const date = toDate(input.date);
    const existing = await tx.oneOffWindow.findMany({ where: { playerId, date } });
    const { absorbed, merged } = absorb(existing.map(asInterval), input);
    await tx.oneOffWindow.deleteMany({ where: { id: { in: absorbed.map((w) => w.id) } } });
    await tx.oneOffWindow.create({
      data: { playerId, date, startMinute: merged.start, endMinute: merged.end },
    });
  });
  return loadAvailability(db, playerId);
};

export const deleteOneOffWindow = async (db: Db, playerId: string, id: string) => {
  await db.$transaction(async (tx) => {
    await lockOnboardedPlayer(tx, playerId);
    await deleteOwnOneOff(tx, playerId, id);
  });
  return loadAvailability(db, playerId);
};

// AVL-01, D-064
export const setMyClubs = async (db: Db, playerId: string, clubIds: string[]) => {
  await db.$transaction(async (tx) => {
    await lockOnboardedPlayer(tx, playerId);
    await ensureActiveClubs(tx, clubIds);
    await tx.playerClub.deleteMany({ where: { playerId } });
    await tx.playerClub.createMany({ data: clubIds.map((clubId) => ({ playerId, clubId })) });
  });
  return loadAvailability(db, playerId);
};
