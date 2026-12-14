import type { Db } from "../db.js";
import type { Prisma } from "../generated/prisma/client.js";

// D-106: the demo world and the real one never meet; a player of the other world does not exist.
export const isDemoPlayer = async (db: Db | Prisma.TransactionClient, playerId: string) =>
  (await db.player.findUnique({ where: { id: playerId }, select: { isDemo: true } }))?.isDemo ??
  false;
