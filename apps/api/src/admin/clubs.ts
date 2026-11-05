import type { AdminListInput, ClubInput, ClubSort } from "@pogramy/validation";

import type { Db } from "../db.js";
import type { Club, Prisma } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";
import { logAction } from "./log.js";

const CLUB_ORDER = {
  NAME: (direction: Prisma.SortOrder) => [{ name: direction }],
  CITY: (direction: Prisma.SortOrder) => [{ city: direction }, { name: "asc" as const }],
  PLAYERS: (direction: Prisma.SortOrder) => [{ players: { _count: direction } }],
  STATUS: (direction: Prisma.SortOrder) => [
    { active: direction === "asc" ? ("desc" as const) : ("asc" as const) },
  ],
} satisfies Record<
  ClubSort["sortBy"],
  (direction: Prisma.SortOrder) => Prisma.ClubOrderByWithRelationInput[]
>;

// ADM-01: hidden clubs too, A–Z by default.
export const listClubs = async (
  db: Db,
  { search, page, pageSize, sortBy, sortDirection }: AdminListInput & ClubSort,
) => {
  const direction = sortDirection === "ASC" ? "asc" : "desc";
  const where: Prisma.ClubWhereInput = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { city: { contains: search, mode: "insensitive" } },
        ],
      }
    : {};
  const [items, total] = await Promise.all([
    db.club.findMany({
      where,
      orderBy: [...CLUB_ORDER[sortBy](direction), { id: direction }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.club.count({ where }),
  ]);
  return { items, total };
};

const findClub = async (tx: Prisma.TransactionClient, id: string) => {
  const club = await tx.club.findUnique({ where: { id } });
  if (!club) {
    throw new DomainError("NOT_FOUND");
  }
  return club;
};

const dataOf = (input: ClubInput) => ({
  name: input.name,
  city: input.city,
  address: input.address || null,
});

// D-018: no duplicates like "Padel Gdynia" and "padel gdynia" in one city.
const ensureUnique = async (tx: Prisma.TransactionClient, input: ClubInput, id?: string) => {
  const duplicate = await tx.club.findFirst({
    where: {
      name: { equals: input.name, mode: "insensitive" },
      city: { equals: input.city, mode: "insensitive" },
      ...(id && { id: { not: id } }),
    },
  });
  if (duplicate) {
    throw new DomainError("DUPLICATE_CLUB");
  }
};

export const createClub = (db: Db, adminId: string, input: ClubInput) =>
  db.$transaction(async (tx) => {
    await ensureUnique(tx, input);
    const club = await tx.club.create({ data: dataOf(input) });
    await logAction(tx, { adminId, action: "CLUB_CREATED", targetClubId: club.id });
    return club;
  });

const CLUB_FIELDS = ["name", "city", "address"] as const;

export const updateClub = (db: Db, adminId: string, id: string, input: ClubInput) =>
  db.$transaction(async (tx) => {
    const before = await findClub(tx, id);
    await ensureUnique(tx, input, id);
    const data = dataOf(input);
    const changedFields = CLUB_FIELDS.filter((field) => before[field] !== data[field]);
    if (changedFields.length === 0) {
      return before;
    }
    const club = await tx.club.update({ where: { id }, data });
    await logAction(tx, {
      adminId,
      action: "CLUB_UPDATED",
      targetClubId: id,
      details: { changedFields },
    });
    return club;
  });

// D-018, D-087: hiding needs no confirmation and keeps the club's history.
export const setClubActive = (db: Db, adminId: string, id: string, active: boolean) =>
  db.$transaction(async (tx): Promise<Club> => {
    const before = await findClub(tx, id);
    if (before.active === active) {
      return before;
    }
    const club = await tx.club.update({ where: { id }, data: { active } });
    await logAction(tx, {
      adminId,
      action: active ? "CLUB_SHOWN" : "CLUB_HIDDEN",
      targetClubId: id,
    });
    return club;
  });
