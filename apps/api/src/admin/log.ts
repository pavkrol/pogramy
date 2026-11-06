import type { ActionSort, AdminListInput } from "@pogramy/validation";

import type { Db } from "../db.js";
import type { AdminActionType, Prisma } from "../generated/prisma/client.js";

type Tx = Prisma.TransactionClient | Db;

const RETENTION_MS = 2 * 365 * 24 * 60 * 60 * 1000;

export interface ActionDetails {
  reason?: string;
  note?: string;
  changedFields?: string[];
}

interface LoggedAction {
  adminId: string;
  action: AdminActionType;
  targetPlayerId?: string;
  targetReportId?: string;
  targetClubId?: string;
  details?: ActionDetails;
}

// SR-PRIV-14: written in the transaction of the action itself; the app never edits an entry.
export const logAction = (tx: Tx, { details, ...action }: LoggedAction) =>
  tx.adminAction.create({ data: { ...action, ...(details && { details: { ...details } }) } });

export const detailsOf = (details: Prisma.JsonValue): ActionDetails => {
  if (details === null || typeof details !== "object" || Array.isArray(details)) {
    return {};
  }
  const { reason, note, changedFields } = details;
  return {
    ...(typeof reason === "string" && { reason }),
    ...(typeof note === "string" && { note }),
    ...(Array.isArray(changedFields) && {
      changedFields: changedFields.filter((field): field is string => typeof field === "string"),
    }),
  };
};

export const matchesPlayer = (search: string) => ({
  OR: [
    { email: { contains: search, mode: "insensitive" as const } },
    { displayName: { contains: search, mode: "insensitive" as const } },
  ],
});

const matchesClub = (search: string) => ({
  OR: [
    { name: { contains: search, mode: "insensitive" as const } },
    { city: { contains: search, mode: "insensitive" as const } },
  ],
});

// ADM-07: newest first, by the admin, the player or the club concerned.
export const listActions = async (
  db: Db,
  { search, page, pageSize, sortDirection }: AdminListInput & ActionSort,
) => {
  const direction = sortDirection === "ASC" ? "asc" : "desc";
  const where = search
    ? {
        OR: [
          { admin: matchesPlayer(search) },
          { targetPlayer: matchesPlayer(search) },
          { targetClub: matchesClub(search) },
        ],
      }
    : {};
  const [items, total] = await Promise.all([
    db.adminAction.findMany({
      where,
      orderBy: [{ createdAt: direction }, { id: direction }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.adminAction.count({ where }),
  ]);
  return { items, total };
};

// D-087: the retention job deletes entries older than 2 years.
export const deleteOldActions = async (db: Db, now = new Date()) =>
  (
    await db.adminAction.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - RETENTION_MS) } },
    })
  ).count;
