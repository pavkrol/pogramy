import type { AdminListInput, PlayerSort, SuspendPlayerInput } from "@pogramy/validation";

import type { Db } from "../db.js";
import type { Player, Prisma } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";
import type { AccountStatus } from "../graphql/generated/resolvers-types.js";
import { notifyCancelled } from "../notifications/service.js";
import { anonymisePlayer, ensureNameMatches } from "../players/account.js";
import { logAction, matchesPlayer } from "./log.js";
import { closeReport } from "./reports.js";

export interface AdminView {
  player: Player;
  grantedAt: Date | null;
  grantedById: string | null;
}

export const statusOf = (
  player: Pick<Player, "suspendedAt" | "deletedAt" | "onboardedAt">,
): AccountStatus => {
  if (player.deletedAt) {
    return "DELETED";
  }
  if (player.suspendedAt) {
    return "SUSPENDED";
  }
  return player.onboardedAt ? "ACTIVE" : "ONBOARDING";
};

const STATUS_FILTERS: Record<AccountStatus, Prisma.PlayerWhereInput> = {
  ACTIVE: { suspendedAt: null, deletedAt: null, onboardedAt: { not: null } },
  ONBOARDING: { suspendedAt: null, deletedAt: null, onboardedAt: null },
  SUSPENDED: { suspendedAt: { not: null }, deletedAt: null },
  DELETED: { deletedAt: { not: null } },
};

const PLAYER_ORDER = {
  NAME: (direction: Prisma.SortOrder) => [{ displayName: direction }],
  EMAIL: (direction: Prisma.SortOrder) => [{ email: direction }],
  CREATED_AT: (direction: Prisma.SortOrder) => [{ createdAt: direction }],
  // Active, then onboarding, then suspended, then deleted (or the reverse).
  STATUS: (direction: Prisma.SortOrder) => [
    { deletedAt: { sort: direction, nulls: direction === "asc" ? "first" : "last" } },
    { suspendedAt: { sort: direction, nulls: direction === "asc" ? "first" : "last" } },
    { onboardedAt: { sort: direction, nulls: direction === "asc" ? "last" : "first" } },
  ],
} satisfies Record<
  PlayerSort["sortBy"],
  (direction: Prisma.SortOrder) => Prisma.PlayerOrderByWithRelationInput[]
>;

// ADM-04, D-087: every account, by name or email; newest first by default.
export const listPlayers = async (
  db: Db,
  {
    search,
    page,
    pageSize,
    status,
    sortBy,
    sortDirection,
  }: AdminListInput & PlayerSort & { status?: AccountStatus | null },
) => {
  const direction = sortDirection === "ASC" ? "asc" : "desc";
  const where: Prisma.PlayerWhereInput = {
    isDemo: false, // D-106
    ...(status && STATUS_FILTERS[status]),
    ...(search && matchesPlayer(search)),
  };
  const [items, total] = await Promise.all([
    db.player.findMany({
      where,
      orderBy: [...PLAYER_ORDER[sortBy](direction), { id: direction }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.player.count({ where }),
  ]);
  return { items, total };
};

const findPlayer = async (db: Db | Prisma.TransactionClient, id: string) => {
  const player = await db.player.findUnique({ where: { id } });
  if (!player || player.deletedAt) {
    throw new DomainError("NOT_FOUND");
  }
  return player;
};

// ADM-04, D-034, D-087: one transaction; an admin loses the role before a suspension.
export const suspendPlayer = async (
  db: Db,
  adminId: string,
  playerId: string,
  input: SuspendPlayerInput,
) => {
  const now = new Date();
  return db.$transaction(async (tx) => {
    const player = await findPlayer(tx, playerId);
    if (player.id === adminId || player.role === "ADMIN" || player.suspendedAt) {
      throw new DomainError("INVALID_STATE");
    }
    if (input.reportId) {
      const report = await tx.report.findUnique({ where: { id: input.reportId } });
      // D-092: a no-show dispute is decided on the rating, never with a suspension.
      if (!report || report.reportedId !== playerId || report.type !== "ABUSE") {
        throw new DomainError("NOT_FOUND");
      }
      await closeReport(tx, adminId, input.reportId, "CONFIRMED", {
        adminNote: input.adminNote ?? "",
        reporterMessage: input.reporterMessage,
      });
    }
    const suspended = await tx.player.update({
      where: { id: playerId },
      data: {
        suspendedAt: now,
        suspensionReason: input.reason,
        suspensionDetails: input.details || null,
      },
    });
    const open = {
      status: { in: ["PENDING" as const, "ACCEPTED" as const] },
      slotStart: { gt: now },
      OR: [{ inviterId: playerId }, { inviteeId: playerId }],
    };
    await notifyCancelled(tx, await tx.invitation.findMany({ where: open }), playerId, now);
    await tx.invitation.updateMany({
      where: open,
      data: { status: "CANCELLED", reason: "ACCOUNT_CLOSED", closedAt: now, seenAt: null },
    });
    await tx.session.deleteMany({ where: { playerId } });
    await logAction(tx, {
      adminId,
      action: "PLAYER_SUSPENDED",
      targetPlayerId: playerId,
      ...(input.reportId && { targetReportId: input.reportId }),
      details: { reason: input.reason, ...(input.adminNote && { note: input.adminNote }) },
    });
    return suspended;
  });
};

// ADM-05, D-093: never an admin; returns the address the confirmation goes to.
export const deletePlayer = (db: Db, adminId: string, playerId: string, typedName: string) =>
  db.$transaction(async (tx) => {
    const player = await findPlayer(tx, playerId);
    if (player.role === "ADMIN") {
      throw new DomainError("INVALID_STATE");
    }
    ensureNameMatches(player.displayName, typedName);
    const { photoKeys } = await anonymisePlayer(tx, playerId);
    await logAction(tx, { adminId, action: "PLAYER_DELETED", targetPlayerId: playerId });
    return { email: player.email, photoKeys };
  });

// ADM-04: cancelled invitations stay cancelled.
export const restorePlayer = (db: Db, adminId: string, playerId: string) =>
  db.$transaction(async (tx) => {
    const player = await findPlayer(tx, playerId);
    if (!player.suspendedAt) {
      throw new DomainError("INVALID_STATE");
    }
    const restored = await tx.player.update({
      where: { id: playerId },
      data: { suspendedAt: null, suspensionReason: null, suspensionDetails: null },
    });
    await logAction(tx, { adminId, action: "PLAYER_RESTORED", targetPlayerId: playerId });
    return restored;
  });

// ADM-06: who made each admin one comes from the audit log; the first admin has no entry.
export const listAdmins = async (db: Db): Promise<AdminView[]> => {
  const admins = await db.player.findMany({
    where: { role: "ADMIN", deletedAt: null },
    orderBy: { displayName: "asc" },
  });
  const grants = await db.adminAction.findMany({
    where: { action: "ADMIN_GRANTED", targetPlayerId: { in: admins.map((admin) => admin.id) } },
    orderBy: { createdAt: "desc" },
  });
  return admins.map((player) => {
    const grant = grants.find((entry) => entry.targetPlayerId === player.id);
    return { player, grantedAt: grant?.createdAt ?? null, grantedById: grant?.adminId ?? null };
  });
};

export const grantAdmin = (db: Db, adminId: string, playerId: string) =>
  db.$transaction(async (tx) => {
    const player = await findPlayer(tx, playerId);
    if (player.role === "ADMIN") {
      throw new DomainError("ALREADY_ADMIN");
    }
    if (player.suspendedAt) {
      throw new DomainError("INVALID_STATE");
    }
    // The app sends a player without onboarding to onboarding first, so they could not reach the panel.
    if (!player.onboardedAt) {
      throw new DomainError("ONBOARDING_REQUIRED");
    }
    const admin = await tx.player.update({ where: { id: playerId }, data: { role: "ADMIN" } });
    const grant = await logAction(tx, {
      adminId,
      action: "ADMIN_GRANTED",
      targetPlayerId: playerId,
    });
    return { player: admin, grantedAt: grant.createdAt, grantedById: adminId };
  });

// ADM-06, D-087: never the viewer's own role and never the last admin.
export const revokeAdmin = (db: Db, adminId: string, playerId: string) =>
  db.$transaction(async (tx) => {
    const player = await findPlayer(tx, playerId);
    if (player.id === adminId || player.role !== "ADMIN") {
      throw new DomainError("INVALID_STATE");
    }
    // Two admins revoking each other at once must not leave none.
    if ((await tx.player.count({ where: { role: "ADMIN", deletedAt: null } })) <= 1) {
      throw new DomainError("INVALID_STATE");
    }
    await tx.player.update({ where: { id: playerId }, data: { role: "PLAYER" } });
    await logAction(tx, { adminId, action: "ADMIN_REVOKED", targetPlayerId: playerId });
    return true;
  });
