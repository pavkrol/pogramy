import type { AdminListInput } from "@pogramy/validation";

import type { Db } from "../db.js";
import {
  type ContentCategory,
  type ContentCheckDecision,
  type ContentStatus,
  type Player,
  Prisma,
} from "../generated/prisma/client.js";
import { type ContentFilter, contentWhere, DAY_MS, DECISION_DAYS } from "./descriptions.js";

export interface AdminContentView {
  id: string;
  kind: "PHOTO" | "DESCRIPTION";
  player: Player;
  photoKey: string | null;
  text: string | null;
  status: ContentStatus;
  checkDecision: ContentCheckDecision | null;
  checkCategories: ContentCategory[];
  checkReason: string | null;
  checkAttempts: number;
  reviewRequestedAt: Date | null;
  createdAt: Date;
  decidedAt: Date | null;
}

interface PageRow {
  id: string;
  kind: AdminContentView["kind"];
}

// The conditions of `contentWhere` in SQL: Prisma cannot page two tables as one list.
const contentCondition = (filter: ContentFilter) => {
  if (filter === "TO_REVIEW") {
    return Prisma.sql`c.status = 'IN_REVIEW'`;
  }
  const since = new Date(Date.now() - DECISION_DAYS * DAY_MS);
  const status =
    filter === "REJECTED_BY_MODEL"
      ? Prisma.sql`c.status = 'REJECTED'`
      : Prisma.sql`c.status = 'APPROVED'`;
  return Prisma.sql`${status} AND c.reviewed_by_id IS NULL AND c.decided_at > ${since}`;
};

// The queue oldest first, so nobody waits longest; the model's decisions newest first.
const contentPage = (db: Db, filter: ContentFilter, { page, pageSize }: AdminListInput) => {
  const condition = Prisma.sql`${contentCondition(filter)} AND NOT p.is_demo AND p.deleted_at IS NULL`;
  const order =
    filter === "TO_REVIEW" ? Prisma.sql`created_at, id` : Prisma.sql`decided_at DESC, id`;
  return db.$queryRaw<PageRow[]>`
    SELECT id, kind FROM (
      SELECT c.id, 'DESCRIPTION' AS kind, c.created_at, c.decided_at
      FROM profile_descriptions c JOIN players p ON p.id = c.player_id
      WHERE ${condition}
      UNION ALL
      SELECT c.id, 'PHOTO' AS kind, c.created_at, c.decided_at
      FROM profile_photos c JOIN players p ON p.id = c.player_id
      WHERE ${condition}
    ) content
    ORDER BY ${order}
    LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`;
};

// ADM-09, D-105: photos and descriptions in one list.
export const listContent = async (db: Db, filter: ContentFilter, input: AdminListInput) => {
  const where = contentWhere(filter);
  const [rows, descriptionTotal, photoTotal] = await Promise.all([
    contentPage(db, filter, input),
    db.profileDescription.count({ where }),
    db.profilePhoto.count({ where }),
  ]);
  const idsOf = (kind: PageRow["kind"]) =>
    rows.filter((row) => row.kind === kind).map((row) => row.id);
  const [descriptions, photos] = await Promise.all([
    db.profileDescription.findMany({
      where: { id: { in: idsOf("DESCRIPTION") } },
      include: { player: true },
    }),
    db.profilePhoto.findMany({ where: { id: { in: idsOf("PHOTO") } }, include: { player: true } }),
  ]);
  const items = new Map<string, AdminContentView>();
  for (const { playerId: _playerId, reviewedById: _reviewer, ...description } of descriptions) {
    items.set(description.id, { ...description, kind: "DESCRIPTION", photoKey: null });
  }
  for (const { playerId: _playerId, reviewedById: _reviewer, key, ...photo } of photos) {
    items.set(photo.id, { ...photo, kind: "PHOTO", photoKey: key, text: null });
  }
  return {
    items: rows.flatMap(({ id }) => items.get(id) ?? []),
    total: descriptionTotal + photoTotal,
  };
};
