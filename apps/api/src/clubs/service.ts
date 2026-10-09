import type { Db, Tx } from "../db.js";
import { DomainError } from "../graphql/errors.js";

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

// D-064: every declared club exists and is active.
export const ensureActiveClubs = async (tx: Tx, clubIds: string[]) => {
  const activeCount = await tx.club.count({ where: { id: { in: clubIds }, active: true } });
  if (activeCount !== clubIds.length) {
    throw new DomainError("VALIDATION_FAILED", "Invalid input", {
      fields: [{ path: "clubIds", message: "Wybierz klub z listy" }],
    });
  }
};
