import type { AdminListInput, ReportDecisionInput, ReportSort } from "@pogramy/validation";

import type { Db } from "../db.js";
import type { Prisma, Report, ReportStatus } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";
import { notify } from "../notifications/service.js";
import { voidNoShow } from "../ratings/disputes.js";
import { logAction, matchesPlayer } from "./log.js";

export interface ReportMessageView {
  authorId: string;
  body: string | null;
  createdAt: Date;
}

interface SnapshotMessage {
  authorId: string;
  body: string | null;
  createdAt: string;
}

const isSnapshotMessage = (value: unknown): value is SnapshotMessage =>
  value !== null &&
  typeof value === "object" &&
  "authorId" in value &&
  typeof value.authorId === "string" &&
  "createdAt" in value &&
  typeof value.createdAt === "string";

const snapshotOf = (report: Pick<Report, "conversationSnapshot">) =>
  Array.isArray(report.conversationSnapshot)
    ? report.conversationSnapshot.flatMap((message: unknown) =>
        isSnapshotMessage(message) ? [message] : [],
      )
    : [];

export const snapshotLength = (report: Report) => snapshotOf(report).length;

const REPORT_ORDER = {
  CREATED_AT: (direction: Prisma.SortOrder) => ({ createdAt: direction }),
  REPORTED: (direction: Prisma.SortOrder) => ({ reported: { displayName: direction } }),
  STATUS: (direction: Prisma.SortOrder) => ({ status: direction }),
} satisfies Record<
  ReportSort["sortBy"],
  (direction: Prisma.SortOrder) => Prisma.ReportOrderByWithRelationInput
>;

// ADM-03, D-087: newest first by default; the id keeps pages stable when values repeat.
export const listReports = async (
  db: Db,
  {
    search,
    page,
    pageSize,
    status,
    sortBy,
    sortDirection,
  }: AdminListInput & ReportSort & { status?: ReportStatus | null },
) => {
  const direction = sortDirection === "ASC" ? "asc" : "desc";
  const where: Prisma.ReportWhereInput = {
    // D-106: the demo world stays out of the admin panel.
    reporter: { isDemo: false },
    ...(status && { status }),
    ...(search && {
      OR: [{ reporter: matchesPlayer(search) }, { reported: matchesPlayer(search) }],
    }),
  };
  const [items, total] = await Promise.all([
    db.report.findMany({
      where,
      orderBy: [REPORT_ORDER[sortBy](direction), { id: direction }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.report.count({ where }),
  ]);
  return { items, total };
};

export const getReport = async (db: Db, id: string) => {
  const report = await db.report.findFirst({ where: { id, reporter: { isDemo: false } } });
  if (!report) {
    throw new DomainError("NOT_FOUND");
  }
  return report;
};

// SR-PRIV-14: reading the copy of private messages is an admin action too.
export const reportConversation = async (db: Db, adminId: string, id: string) => {
  const report = await getReport(db, id);
  await logAction(db, {
    adminId,
    action: "REPORT_CONVERSATION_VIEWED",
    targetReportId: report.id,
    targetPlayerId: report.reportedId,
  });
  return snapshotOf(report).map((message): ReportMessageView => ({
    ...message,
    createdAt: new Date(message.createdAt),
  }));
};

export const closeReport = async (
  tx: Prisma.TransactionClient,
  adminId: string,
  id: string,
  status: "CONFIRMED" | "REJECTED",
  { adminNote, reporterMessage }: ReportDecisionInput,
) => {
  const report = await tx.report.findUnique({ where: { id } });
  if (!report) {
    throw new DomainError("NOT_FOUND");
  }
  if (report.status !== "OPEN") {
    throw new DomainError("INVALID_STATE");
  }
  if (report.type === "NO_SHOW_DISPUTE" && status === "CONFIRMED" && report.attendanceCheckId) {
    await voidNoShow(tx, report.attendanceCheckId);
  }
  const closed = await tx.report.update({
    where: { id },
    data: {
      status,
      adminNote,
      reporterMessage: reporterMessage || null,
      resolvedById: adminId,
      resolvedAt: new Date(),
    },
  });
  // D-087: the reporter always learns that the report was looked at.
  await notify(tx, [{ event: "REPORT_RESOLVED", recipientId: report.reporterId, reportId: id }]);
  await logAction(tx, {
    adminId,
    action: status === "CONFIRMED" ? "REPORT_CONFIRMED" : "REPORT_REJECTED",
    targetReportId: id,
    targetPlayerId: report.reportedId,
    details: { note: adminNote },
  });
  return closed;
};

// ADM-03, D-087: neither decision changes the reported player's account or tells them.
export const decideReport = (
  db: Db,
  adminId: string,
  id: string,
  status: "CONFIRMED" | "REJECTED",
  input: ReportDecisionInput,
) => db.$transaction((tx) => closeReport(tx, adminId, id, status, input));
