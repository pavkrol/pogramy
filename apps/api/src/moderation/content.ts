import type { AdminListInput } from "@pogramy/validation";

import type { Db } from "../db.js";
import type {
  ContentCategory,
  ContentCheckDecision,
  ContentStatus,
  Player,
} from "../generated/prisma/client.js";
import { type ContentFilter, contentWhere } from "./descriptions.js";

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

// ADM-09, D-105: photos and descriptions in one list.
export const listContent = async (
  db: Db,
  filter: ContentFilter,
  { page, pageSize }: AdminListInput,
) => {
  const isQueue = filter === "TO_REVIEW";
  const where = contentWhere(filter);
  const end = page * pageSize;
  // The queue oldest first, so nobody waits longest; the model's decisions newest first.
  const orderBy = isQueue ? { createdAt: "asc" as const } : { decidedAt: "desc" as const };
  const [descriptions, descriptionTotal, photos, photoTotal] = await Promise.all([
    db.profileDescription.findMany({ where, include: { player: true }, orderBy, take: end }),
    db.profileDescription.count({ where }),
    db.profilePhoto.findMany({ where, include: { player: true }, orderBy, take: end }),
    db.profilePhoto.count({ where }),
  ]);
  const items: AdminContentView[] = [
    ...descriptions.map(({ playerId: _playerId, reviewedById: _reviewer, ...description }) => ({
      ...description,
      kind: "DESCRIPTION" as const,
      photoKey: null,
    })),
    ...photos.map(({ playerId: _playerId, reviewedById: _reviewer, key, ...photo }) => ({
      ...photo,
      kind: "PHOTO" as const,
      photoKey: key,
      text: null,
    })),
  ];
  const sorted = items.sort((a, b) =>
    isQueue
      ? a.createdAt.getTime() - b.createdAt.getTime()
      : (b.decidedAt?.getTime() ?? 0) - (a.decidedAt?.getTime() ?? 0),
  );
  return { items: sorted.slice((page - 1) * pageSize, end), total: descriptionTotal + photoTotal };
};
