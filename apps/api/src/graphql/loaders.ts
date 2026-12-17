import DataLoader from "dataloader";

import { clubsOfPlayers } from "../clubs/service.js";
import type { Db } from "../db.js";
import { approvedPhotoKeys } from "../photos/service.js";
import { visibleRecurringWindows } from "../players/profile.js";
import {
  relationshipsOf,
  type ViewerRelations,
  viewerRelations,
} from "../players/relationships.js";
import { attendanceOf, levelAssessmentOf, myRatingsFor } from "../ratings/service.js";
import { DomainError } from "./errors.js";

const requireViewer = (viewerId: string | null) => {
  if (!viewerId) {
    throw new DomainError("UNAUTHENTICATED");
  }
  return viewerId;
};

// One set per request, so a list of players costs one query per field instead of one per player.
export const createLoaders = (db: Db, viewerId: string | null) => {
  let relations: Promise<ViewerRelations> | undefined;
  const relationsOfViewer = () => {
    relations ??= viewerRelations(db, requireViewer(viewerId));
    return relations;
  };
  return {
    relationsOfViewer,
    player: new DataLoader(async (playerIds: readonly string[]) => {
      const players = await db.player.findMany({ where: { id: { in: [...playerIds] } } });
      return playerIds.map((playerId) => players.find((player) => player.id === playerId) ?? null);
    }),
    club: new DataLoader(async (clubIds: readonly string[]) => {
      const clubs = await db.club.findMany({ where: { id: { in: [...clubIds] } } });
      return clubIds.map((clubId) => clubs.find((club) => club.id === clubId) ?? null);
    }),
    clubs: new DataLoader((playerIds: readonly string[]) => clubsOfPlayers(db, playerIds)),
    relationship: new DataLoader(async (playerIds: readonly string[]) =>
      relationshipsOf(db, requireViewer(viewerId), await relationsOfViewer(), playerIds),
    ),
    recurringWindows: new DataLoader(async (playerIds: readonly string[]) =>
      visibleRecurringWindows(db, requireViewer(viewerId), await relationsOfViewer(), playerIds),
    ),
    invitation: new DataLoader(async (invitationIds: readonly string[]) => {
      const invitations = await db.invitation.findMany({
        where: { id: { in: [...invitationIds] } },
      });
      return invitationIds.map(
        (id) => invitations.find((invitation) => invitation.id === id) ?? null,
      );
    }),
    attendance: new DataLoader((playerIds: readonly string[]) => attendanceOf(db, playerIds)),
    levelAssessment: new DataLoader((playerIds: readonly string[]) =>
      levelAssessmentOf(db, playerIds),
    ),
    myRating: new DataLoader((invitationIds: readonly string[]) =>
      myRatingsFor(db, requireViewer(viewerId), invitationIds),
    ),
    photo: new DataLoader((playerIds: readonly string[]) => approvedPhotoKeys(db, playerIds)),
    followedByMe: new DataLoader(async (playerIds: readonly string[]) => {
      const { followedIds } = await relationsOfViewer();
      return playerIds.map((playerId) => followedIds.has(playerId));
    }),
  };
};

export type Loaders = ReturnType<typeof createLoaders>;
