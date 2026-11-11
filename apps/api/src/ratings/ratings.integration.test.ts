import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  graphql,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
} from "../../test/harness.js";
import { expireRatings, requestRatings } from "./service.js";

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
let clubId: string;

const HOUR_MS = 60 * 60 * 1000;

const onboard = async (email: string, displayName: string) =>
  (
    await t.db.player.update({
      where: { email },
      data: {
        onboardedAt: new Date(),
        displayName,
        level: "C1_B3",
        clubs: { create: [{ clubId }] },
      },
    })
  ).id;

const game = (hoursAgo: number, data: { status?: "ACCEPTED" | "CANCELLED" } = {}) =>
  t.db.invitation.create({
    data: {
      inviterId,
      inviteeId,
      clubId,
      slotStart: new Date(Date.now() - (hoursAgo + 1.5) * HOUR_MS),
      slotEnd: new Date(Date.now() - hoursAgo * HOUR_MS),
      status: data.status ?? "ACCEPTED",
      respondedAt: new Date(),
      ...(data.status === "CANCELLED" && { reason: "BY_INVITER", closedAt: new Date() }),
    },
  });

beforeEach(async () => {
  clubId = (await t.db.club.create({ data: { name: "Kortownia", city: "Gdynia" } })).id;
  inviterCookie = await signInCookie(t, "ola@example.com");
  inviterId = await onboard("ola@example.com", "Ola");
  inviteeCookie = await signInCookie(t, "kuba@example.com");
  inviteeId = await onboard("kuba@example.com", "Kuba");
});

const call = async <T>(query: string, variables: Record<string, unknown>, cookie: string) => {
  const response = await graphql<T>(t.app, query, variables, cookie);
  return { data: response.data, code: response.errors?.[0]?.extensions.code };
};

const PENDING = "{ pendingRatings { id kind ratedPlayer { id } invitation { id } } }";
const RATE_INVITEE = `mutation ($id: ID!, $attended: Boolean!, $level: LevelAssessment) {
  rateInvitee(attendanceCheckId: $id, attended: $attended, levelAssessment: $level) { status attended levelAssessment }
}`;
const RATE_INVITER = `mutation ($id: ID!, $level: LevelAssessment!) {
  rateInviter(attendanceCheckId: $id, levelAssessment: $level) { status levelAssessment }
}`;
const SUMMARY = `query ($id: ID!) { player(id: $id) {
  attendance { attended rated } levelAssessment { correct shouldBeHigher shouldBeLower rated }
} }`;

type Pending = { pendingRatings: { id: string; kind: string; ratedPlayer: { id: string } }[] };

const pendingOf = async (cookie: string) =>
  (await call<Pending>(PENDING, {}, cookie)).data?.pendingRatings ?? [];

describe("rating requests (SYS-03, D-033, D-091)", () => {
  it("asks both parties once the slot ended, only for accepted games, once", async () => {
    await game(1);
    await game(-2);
    await game(1, { status: "CANCELLED" });

    expect(await requestRatings(t.db)).toBe(2);
    expect(await requestRatings(t.db)).toBe(0);

    const [forInviter] = await pendingOf(inviterCookie);
    expect(forInviter).toMatchObject({
      kind: "INVITER_RATES_INVITEE",
      ratedPlayer: { id: inviteeId },
    });
    const [forInvitee] = await pendingOf(inviteeCookie);
    expect(forInvitee).toMatchObject({
      kind: "INVITEE_RATES_INVITER",
      ratedPlayer: { id: inviterId },
    });
  });

  it("expires a request a week after it was made", async () => {
    await game(1);
    await requestRatings(t.db);
    expect(await expireRatings(t.db, new Date(Date.now() + 6 * 24 * HOUR_MS))).toBe(0);
    expect(await expireRatings(t.db, new Date(Date.now() + 7 * 24 * HOUR_MS))).toBe(2);
    expect(await pendingOf(inviterCookie)).toEqual([]);
  });
});

describe("rating (GAME-10, GAME-12, D-031)", () => {
  beforeEach(async () => {
    await game(1);
    await requestRatings(t.db);
  });

  it("counts both ratings in the aggregates, never individual ratings", async () => {
    const [forInviter] = await pendingOf(inviterCookie);
    const [forInvitee] = await pendingOf(inviteeCookie);
    expect(
      (
        await call(
          RATE_INVITEE,
          { id: forInviter?.id, attended: true, level: "SHOULD_BE_HIGHER" },
          inviterCookie,
        )
      ).data,
    ).toEqual({
      rateInvitee: { status: "SUBMITTED", attended: true, levelAssessment: "SHOULD_BE_HIGHER" },
    });
    await call(RATE_INVITER, { id: forInvitee?.id, level: "CORRECT" }, inviteeCookie);

    expect((await call(SUMMARY, { id: inviteeId }, inviterCookie)).data).toEqual({
      player: {
        attendance: { attended: 1, rated: 1 },
        levelAssessment: { correct: 0, shouldBeHigher: 1, shouldBeLower: 0, rated: 1 },
      },
    });
    expect((await call(SUMMARY, { id: inviterId }, inviteeCookie)).data).toEqual({
      player: {
        attendance: { attended: 0, rated: 0 },
        levelAssessment: { correct: 1, shouldBeHigher: 0, shouldBeLower: 0, rated: 1 },
      },
    });
  });

  it("marking absent cancels the invitee's rating, also a submitted one", async () => {
    const [forInvitee] = await pendingOf(inviteeCookie);
    await call(RATE_INVITER, { id: forInvitee?.id, level: "SHOULD_BE_LOWER" }, inviteeCookie);
    const [forInviter] = await pendingOf(inviterCookie);
    await call(RATE_INVITEE, { id: forInviter?.id, attended: false }, inviterCookie);

    expect(
      (await call<{ player: unknown }>(SUMMARY, { id: inviterId }, inviteeCookie)).data?.player,
    ).toMatchObject({
      levelAssessment: { rated: 0 },
    });
    expect(
      (await call<{ player: unknown }>(SUMMARY, { id: inviteeId }, inviterCookie)).data?.player,
    ).toMatchObject({
      attendance: { attended: 0, rated: 1 },
    });
    expect(
      await t.db.attendanceCheck.findFirst({ where: { kind: "INVITEE_RATES_INVITER" } }),
    ).toMatchObject({ status: "CANCELLED", levelAssessment: "SHOULD_BE_LOWER" });
  });

  it("rates once, only the own request, with a level unless absent", async () => {
    const [forInviter] = await pendingOf(inviterCookie);
    expect(
      (await call(RATE_INVITEE, { id: forInviter?.id, attended: true }, inviterCookie)).code,
    ).toBe("VALIDATION_FAILED");
    expect(
      (
        await call(
          RATE_INVITEE,
          { id: forInviter?.id, attended: false, level: "CORRECT" },
          inviterCookie,
        )
      ).code,
    ).toBe("VALIDATION_FAILED");
    expect(
      (
        await call(
          RATE_INVITEE,
          { id: forInviter?.id, attended: true, level: "CORRECT" },
          inviteeCookie,
        )
      ).code,
    ).toBe("NOT_FOUND");
    expect(
      (await call(RATE_INVITER, { id: forInviter?.id, level: "CORRECT" }, inviterCookie)).code,
    ).toBe("NOT_FOUND");

    await call(
      RATE_INVITEE,
      { id: forInviter?.id, attended: true, level: "CORRECT" },
      inviterCookie,
    );
    expect(
      (
        await call(
          RATE_INVITEE,
          { id: forInviter?.id, attended: true, level: "CORRECT" },
          inviterCookie,
        )
      ).code,
    ).toBe("INVALID_STATE");
    expect(await pendingOf(inviterCookie)).toEqual([]);
  });

  it("shows the viewer's own rating on the invitation", async () => {
    const result = await call<{ invitations: { myRating: { kind: string; status: string } }[] }>(
      "{ invitations(status: [ACCEPTED]) { myRating { kind status } } }",
      {},
      inviteeCookie,
    );
    expect(result.data?.invitations[0]?.myRating).toEqual({
      kind: "INVITEE_RATES_INVITER",
      status: "REQUESTED",
    });
  });
});
