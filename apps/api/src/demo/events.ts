import type { AdminListInput } from "@pogramy/validation";
import type { FastifyBaseLogger } from "fastify";

import type { Db } from "../db.js";
import type { Prisma } from "../generated/prisma/client.js";

const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

// D-112: written after the response; a failed write is logged and never fails the request.
export const recordDemoEvents = (
  db: Db,
  log: FastifyBaseLogger,
  events: Prisma.DemoEventCreateManyInput[],
) => {
  if (events.length === 0) {
    return;
  }
  void db.demoEvent
    .createMany({ data: events })
    .catch((error: unknown) => log.error(error, "demo events not saved"));
};

const countByVisit = async (db: Db, where: Prisma.DemoEventWhereInput) =>
  new Map(
    (await db.demoEvent.groupBy({ by: ["visitId"], where, _count: { _all: true } })).map(
      (group) => [group.visitId, group._count._all],
    ),
  );

// ADM-10: the latest visit first.
export const listDemoVisits = async (db: Db, { page, pageSize }: AdminListInput) => {
  const [groups, all] = await Promise.all([
    db.demoEvent.groupBy({
      by: ["visitId"],
      _min: { createdAt: true },
      _max: { createdAt: true },
      orderBy: [{ _min: { createdAt: "desc" } }, { visitId: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.demoEvent.groupBy({ by: ["visitId"] }),
  ]);
  const visitIds = groups.map((group) => group.visitId);
  const [actions, rejected] = await Promise.all([
    countByVisit(db, { visitId: { in: visitIds }, kind: "MUTATION" }),
    countByVisit(db, { visitId: { in: visitIds }, errorCode: { not: null } }),
  ]);
  return {
    items: groups.flatMap(({ visitId, _min, _max }) =>
      _min.createdAt && _max.createdAt
        ? [
            {
              id: visitId,
              startedAt: _min.createdAt,
              lastEventAt: _max.createdAt,
              actionCount: actions.get(visitId) ?? 0,
              rejectedCount: rejected.get(visitId) ?? 0,
            },
          ]
        : [],
    ),
    total: all.length,
  };
};

export const listDemoVisitEvents = (db: Db, visitId: string) =>
  db.demoEvent.findMany({
    where: { visitId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

// D-112: the retention job deletes events older than 30 days.
export const deleteOldDemoEvents = async (db: Db, now = new Date()) =>
  (
    await db.demoEvent.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - RETENTION_MS) } },
    })
  ).count;
