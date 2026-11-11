import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  graphql,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
} from "../../test/harness.js";
import { requestRatings } from "./service.js";

let t: TestApp;

beforeAll(async () => {
  t = await startApp();
});

afterEach(async () => {
  await resetDatabase(t.db);
});

afterAll(async () => {
  await t.app.close();
});

let inviterCookie: string;
let inviterId: string;
let inviteeCookie: string;
let inviteeId: string;
let adminCookie: string;
let clubId: string;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const onboard = async (email: string, displayName: string, data: Record<string, unknown> = {}) =>
  (
    await t.db.player.update({
      where: { email },
      data: {
        onboardedAt: new Date(),
        displayName,
        level: "C1_B3",
        clubs: { create: [{ clubId }] },
        ...data,
      },
    })
  ).id;

let gameCount = 0;
const game = async () => {
  gameCount += 1;
  const slotEnd = new Date(Date.now() - gameCount * DAY_MS);
  return t.db.invitation.create({
    data: {
      inviterId,
      inviteeId,
      clubId,
      slotStart: new Date(slotEnd.getTime() - 1.5 * HOUR_MS),
      slotEnd,
      status: "ACCEPTED",
      respondedAt: new Date(),
    },
  });
};

const call = async <T>(query: string, variables: Record<string, unknown>, cookie: string) => {
  const response = await graphql<T>(t.app, query, variables, cookie);
  return { data: response.data, code: response.errors?.[0]?.extensions.code };
};

const RATE_INVITEE = `mutation ($id: ID!) { rateInvitee(attendanceCheckId: $id, attended: false) { id } }`;
const RATE_INVITER = `mutation ($id: ID!) { rateInviter(attendanceCheckId: $id, levelAssessment: CORRECT) { id } }`;
const ABSENCES = "{ absences { id dispute nextDisputeAt disputeUntil invitation { id } } }";
const DISPUTE = `mutation ($id: ID!, $body: String!, $copy: Boolean!) {
  disputeNoShow(attendanceCheckId: $id, body: $body, includeConversation: $copy)
}`;
const CLOSE = `mutation ($id: ID!) { closeAbsence(attendanceCheckId: $id) }`;

type Absences = {
  absences: { id: string; dispute: string; nextDisputeAt: string | null; disputeUntil: string }[];
};

// The inviter marks the invitee absent; with `isInviteeFirst` the invitee had rated the level before.
const markAbsent = async (isInviteeFirst = false) => {
  const invitation = await game();
  await requestRatings(t.db);
  const checks = await t.db.attendanceCheck.findMany({ where: { invitationId: invitation.id } });
  const byInviter = checks.find((check) => check.kind === "INVITER_RATES_INVITEE");
  const byInvitee = checks.find((check) => check.kind === "INVITEE_RATES_INVITER");
  if (isInviteeFirst) {
    await call(RATE_INVITER, { id: byInvitee?.id }, inviteeCookie);
  }
  await call(RATE_INVITEE, { id: byInviter?.id }, inviterCookie);
  return { invitation, checkId: byInviter?.id ?? "" };
};

const absencesOf = async (cookie: string) =>
  (await call<Absences>(ABSENCES, {}, cookie)).data?.absences ?? [];

beforeEach(async () => {
  gameCount = 0;
  clubId = (await t.db.club.create({ data: { name: "Kortownia", city: "Gdynia" } })).id;
  inviterCookie = await signInCookie(t, "ola@example.com");
  inviterId = await onboard("ola@example.com", "Ola");
  inviteeCookie = await signInCookie(t, "kuba@example.com");
  inviteeId = await onboard("kuba@example.com", "Kuba");
  adminCookie = await signInCookie(t, "admin@example.com");
  await onboard("admin@example.com", "Admin", { role: "ADMIN" });
});

describe("absence notice (GAME-13, D-092)", () => {
  it("shows the no-show to the invitee only, for a week, until closed", async () => {
    const { invitation, checkId } = await markAbsent();
    const [absence] = await absencesOf(inviteeCookie);
    expect(absence).toMatchObject({ id: checkId, dispute: "AVAILABLE", nextDisputeAt: null });
    expect(await absencesOf(inviterCookie)).toEqual([]);

    expect((await call(CLOSE, { id: checkId }, inviteeCookie)).data).toEqual({
      closeAbsence: true,
    });
    expect(await absencesOf(inviteeCookie)).toEqual([]);
    expect(
      (await call(DISPUTE, { id: checkId, body: "Byłem", copy: false }, inviteeCookie)).code,
    ).toBe("INVALID_STATE");

    await t.db.attendanceCheck.update({
      where: { id: checkId },
      data: { absenceClosedAt: null, submittedAt: new Date(Date.now() - 8 * DAY_MS) },
    });
    expect(await absencesOf(inviteeCookie)).toEqual([]);
    expect(invitation.id).toBeTruthy();
  });

  it("files a dispute against the inviter, with the copy only when chosen", async () => {
    await call(
      'mutation ($id: ID!) { sendMessage(playerId: $id, body: "Jestem na korcie") { id } }',
      { id: inviterId },
      inviteeCookie,
    );
    const first = await markAbsent();
    const second = await markAbsent();

    expect(
      (await call(DISPUTE, { id: first.checkId, body: "  ", copy: false }, inviteeCookie)).code,
    ).toBe("VALIDATION_FAILED");
    await call(DISPUTE, { id: first.checkId, body: "Byłem na korcie", copy: false }, inviteeCookie);
    await call(DISPUTE, { id: second.checkId, body: "Też byłem", copy: true }, inviteeCookie);

    const reports = await t.db.report.findMany({ orderBy: { createdAt: "asc" } });
    const detail = await call<{ adminReport: { attendanceCheck: { invitation: { id: string } } } }>(
      "query ($id: ID!) { adminReport(id: $id) { attendanceCheck { invitation { id } } } }",
      { id: reports[0]?.id },
      adminCookie,
    );
    expect(detail.data?.adminReport.attendanceCheck.invitation.id).toBe(first.invitation.id);
    expect(
      reports.map((report) => [report.type, report.reporterId, report.reportedId, report.body]),
    ).toEqual([
      ["NO_SHOW_DISPUTE", inviteeId, inviterId, "Byłem na korcie"],
      ["NO_SHOW_DISPUTE", inviteeId, inviterId, "Też byłem"],
    ]);
    expect(reports[0]?.conversationSnapshot).toBeNull();
    expect(reports[1]?.conversationSnapshot).toMatchObject([{ body: "Jestem na korcie" }]);
    expect(await absencesOf(inviteeCookie)).toEqual([]);
  });

  it("allows five disputes in 30 days", async () => {
    const absences = [];
    for (let index = 0; index < 6; index += 1) {
      absences.push(await markAbsent());
    }
    for (const absence of absences.slice(0, 5)) {
      await call(DISPUTE, { id: absence.checkId, body: "Byłem", copy: false }, inviteeCookie);
    }
    const [last] = await absencesOf(inviteeCookie);
    expect(last).toMatchObject({ dispute: "LIMIT_REACHED" });
    expect(last?.nextDisputeAt).toBeTruthy();
    expect(
      (await call(DISPUTE, { id: absences[5]?.checkId, body: "Byłem", copy: false }, inviteeCookie))
        .code,
    ).toBe("RATE_LIMITED");
  });
});

describe("dispute decisions (ADM-03, ADM-04, D-031, D-092)", () => {
  const CONFIRM = `mutation ($id: ID!) { confirmReport(id: $id, input: { adminNote: "Był na korcie" }) { status } }`;
  const REJECT = `mutation ($id: ID!) { rejectReport(id: $id, input: { adminNote: "Brak dowodów" }) { status } }`;
  const SUMMARY = `query ($id: ID!) { player(id: $id) { attendance { rated } levelAssessment { rated } } }`;

  it("voiding brings back the invitee's level rating; rejecting keeps the no-show", async () => {
    const voided = await markAbsent(true);
    const kept = await markAbsent(true);
    await call(DISPUTE, { id: voided.checkId, body: "Byłem", copy: false }, inviteeCookie);
    await call(DISPUTE, { id: kept.checkId, body: "Byłem", copy: false }, inviteeCookie);
    const [first, second] = await t.db.report.findMany({ orderBy: { createdAt: "asc" } });

    await call(CONFIRM, { id: first?.id }, adminCookie);
    await call(REJECT, { id: second?.id }, adminCookie);

    expect(await t.db.attendanceCheck.findUnique({ where: { id: voided.checkId } })).toMatchObject({
      status: "VOIDED",
    });
    expect(await t.db.attendanceCheck.findUnique({ where: { id: kept.checkId } })).toMatchObject({
      status: "SUBMITTED",
    });
    expect((await call(SUMMARY, { id: inviteeId }, inviterCookie)).data).toEqual({
      player: { attendance: { rated: 1 }, levelAssessment: { rated: 0 } },
    });
    expect((await call(SUMMARY, { id: inviterId }, inviteeCookie)).data).toEqual({
      player: { attendance: { rated: 0 }, levelAssessment: { rated: 1 } },
    });
  });

  it("an admin turns a player's disputes off and back on, in the log", async () => {
    const { checkId } = await markAbsent();
    const BLOCK = `mutation ($id: ID!) { blockNoShowDisputes(playerId: $id) { areNoShowDisputesBlocked } }`;
    const UNBLOCK = `mutation ($id: ID!) { unblockNoShowDisputes(playerId: $id) { areNoShowDisputesBlocked } }`;

    expect((await call(BLOCK, { id: inviteeId }, inviterCookie)).code).toBe("FORBIDDEN");
    expect((await call(BLOCK, { id: inviteeId }, adminCookie)).data).toEqual({
      blockNoShowDisputes: { areNoShowDisputesBlocked: true },
    });
    expect((await absencesOf(inviteeCookie))[0]).toMatchObject({ dispute: "BLOCKED" });
    expect(
      (await call(DISPUTE, { id: checkId, body: "Byłem", copy: false }, inviteeCookie)).code,
    ).toBe("FORBIDDEN");

    await call(UNBLOCK, { id: inviteeId }, adminCookie);
    expect((await absencesOf(inviteeCookie))[0]).toMatchObject({ dispute: "AVAILABLE" });
    expect(
      (await t.db.adminAction.findMany({ orderBy: { createdAt: "asc" } })).map(
        (entry) => entry.action,
      ),
    ).toEqual(["NO_SHOW_DISPUTES_BLOCKED", "NO_SHOW_DISPUTES_UNBLOCKED"]);
  });

  it("never suspends through a dispute", async () => {
    const { checkId } = await markAbsent();
    await call(DISPUTE, { id: checkId, body: "Byłem", copy: false }, inviteeCookie);
    const report = await t.db.report.findFirstOrThrow();
    const result = await call(
      `mutation ($id: ID!, $report: ID!) { suspendPlayer(id: $id, input: { reason: SPAM, reportId: $report, adminNote: "x" }) { id } }`,
      { id: inviterId, report: report.id },
      adminCookie,
    );
    expect(result.code).toBe("NOT_FOUND");
  });
});
