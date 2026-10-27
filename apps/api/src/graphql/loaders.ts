import DataLoader from "dataloader";

import { clubsOfPlayers } from "../clubs/service.js";
import type { Db } from "../db.js";
import { visibleRecurringWindows } from "../players/profile.js";
import {
  relationshipsOf,
  type ViewerRelations,
  viewerRelations,
} from "../players/relationships.js";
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
    followedByMe: new DataLoader(async (playerIds: readonly string[]) => {
      const { followedIds } = await relationsOfViewer();
      return playerIds.map((playerId) => followedIds.has(playerId));
    }),
  };
};

export type Loaders = ReturnType<typeof createLoaders>;
