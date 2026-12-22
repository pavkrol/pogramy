import type { AdminListInput } from "@pogramy/validation";

import type { Db } from "../db.js";
import type {
  ContentCategory,
  ContentCheckDecision,
  ContentStatus,
  Player,
} from "../generated/prisma/client.js";
import { pendingPhotoCount, waitingPhotos } from "../photos/service.js";
import { type ContentFilter, descriptionsWhere } from "./descriptions.js";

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

const NOT_CHECKED = {
  checkDecision: null,
  checkCategories: [],
  checkReason: null,
  checkAttempts: 0,
  reviewRequestedAt: null,
};

// ADM-09, D-105: photos and descriptions in one list; photos are not checked by the model yet.
export const listContent = async (
  db: Db,
  filter: ContentFilter,
  { page, pageSize }: AdminListInput,
) => {
  const isQueue = filter === "TO_REVIEW";
  const where = descriptionsWhere(filter);
  const end = page * pageSize;
  const [descriptions, descriptionTotal, photos, photoTotal] = await Promise.all([
    db.profileDescription.findMany({
      where,
      include: { player: true },
      // The queue oldest first, so nobody waits longest; the model's decisions newest first.
      orderBy: isQueue ? { createdAt: "asc" } : { decidedAt: "desc" },
      take: end,
    }),
    db.profileDescription.count({ where }),
    isQueue ? waitingPhotos(db, end) : [],
    isQueue ? pendingPhotoCount(db) : 0,
  ]);
  const items: AdminContentView[] = [
    ...descriptions.map(({ playerId: _playerId, reviewedById: _reviewer, ...description }) => ({
      ...description,
      kind: "DESCRIPTION" as const,
      photoKey: null,
    })),
    ...photos.map(({ key, player, id, status, createdAt, reviewedAt }) => ({
      ...NOT_CHECKED,
      id,
      kind: "PHOTO" as const,
      player,
      photoKey: key,
      text: null,
      status,
      createdAt,
      decidedAt: reviewedAt,
    })),
  ];
  const sorted = items.sort((a, b) =>
    isQueue
      ? a.createdAt.getTime() - b.createdAt.getTime()
      : (b.decidedAt?.getTime() ?? 0) - (a.decidedAt?.getTime() ?? 0),
  );
  return { items: sorted.slice((page - 1) * pageSize, end), total: descriptionTotal + photoTotal };
};
