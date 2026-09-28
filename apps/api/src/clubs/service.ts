import type { Db } from "../db.js";

// Inactive clubs are hidden from lists but keep their history (D-018).
export const activeClubs = (db: Db, city?: string | null) =>
  db.club.findMany({
    where: { active: true, ...(city && { city }) },
    orderBy: [{ city: "asc" }, { name: "asc" }],
  });

export const playerClubs = (db: Db, playerId: string) =>
  db.club.findMany({
    where: { active: true, players: { some: { playerId } } },
    orderBy: { name: "asc" },
  });
