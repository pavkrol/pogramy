import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  graphql,
  isSignedIn,
  PASSWORD,
  post,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
} from "../../test/harness.js";
import { requestRatings } from "../ratings/service.js";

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

let olaCookie: string;
let olaId: string;
let kubaCookie: string;
let kubaId: string;
let adminCookie: string;
let adminId: string;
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

const call = async <T>(query: string, variables: Record<string, unknown>, cookie: string) => {
  const response = await graphql<T>(t.app, query, variables, cookie);
  return {
    data: response.data,
    code: response.errors?.[0]?.extensions.code,
    fields: response.errors?.[0]?.extensions.fields,
  };
};

const PROFILE = {
  displayName: "Ola Nowak",
  preferredSide: "RIGHT",
  level: "B2_B1",
  playingSince: "2022-05-01",
  activities: ["TRAINING", "TOURNAMENT"],
};
const UPDATE_PROFILE = `mutation ($input: UpdateProfileInput!) {
  updateProfile(input: $input) { profile { displayName preferredSide level playingSince activities clubs { name } } }
}`;
const profileInput = () => ({ ...PROFILE, clubIds: [clubId] });
const LEVEL_RATED = `query ($id: ID!) { player(id: $id) { levelAssessment { rated } } }`;
const DELETE_ACCOUNT = `mutation ($name: String!) { deleteAccount(displayName: $name) }`;
const DELETE_PLAYER = `mutation ($id: ID!, $name: String!) { deletePlayer(id: $id, displayName: $name) }`;

beforeEach(async () => {
  clubId = (await t.db.club.create({ data: { name: "Kortownia", city: "Gdynia" } })).id;
  olaCookie = await signInCookie(t, "ola@example.com");
  olaId = await onboard("ola@example.com", "Ola");
  kubaCookie = await signInCookie(t, "kuba@example.com");
  kubaId = await onboard("kuba@example.com", "Kuba");
  adminCookie = await signInCookie(t, "admin@example.com");
  adminId = await onboard("admin@example.com", "Admin", { role: "ADMIN" });
});

describe("setLocale (D-104)", () => {
  it("starts empty and keeps the chosen language", async () => {
    const LOCALE = `query { me { locale } }`;
    expect((await call(LOCALE, {}, olaCookie)).data).toEqual({ me: { locale: null } });
    await call(`mutation { setLocale(locale: EN) { locale } }`, {}, olaCookie);
    expect((await call(LOCALE, {}, olaCookie)).data).toEqual({ me: { locale: "EN" } });
  });
});

describe("updateProfile (PRO-02, D-093, D-100)", () => {
  it("saves the whole form and replaces the clubs", async () => {
    const other = await t.db.club.create({ data: { name: "Padbox", city: "Gdańsk" } });
    const input = { ...PROFILE, clubIds: [other.id] };
    expect((await call(UPDATE_PROFILE, { input }, olaCookie)).data).toEqual({
      updateProfile: { profile: { ...PROFILE, clubs: [{ name: "Padbox" }] } },
    });
  });

  it("saves a trimmed description for the check, removes an empty one and refuses a long one (D-102, D-105)", async () => {
    const BIO = `mutation ($input: UpdateProfileInput!) { updateProfile(input: $input) { profile { bio } descriptionReview { text } } }`;
    expect(
      (await call(BIO, { input: { ...profileInput(), bio: "  Gram wieczorami.  " } }, olaCookie))
        .data,
    ).toEqual({
      updateProfile: { profile: { bio: null }, descriptionReview: { text: "Gram wieczorami." } },
    });
    expect((await call(BIO, { input: { ...profileInput(), bio: " " } }, olaCookie)).data).toEqual({
      updateProfile: { profile: { bio: null }, descriptionReview: null },
    });
    expect(
      (await call(BIO, { input: { ...profileInput(), bio: "x".repeat(201) } }, olaCookie)).fields,
    ).toMatchObject([{ path: "bio" }]);
  });

  it("rejects an inactive club and keeps the profile unchanged", async () => {
    const closed = await t.db.club.create({
      data: { name: "Zamknięty", city: "Gdańsk", active: false },
    });
    const input = { ...profileInput(), displayName: "Inna", clubIds: [closed.id] };
    expect((await call(UPDATE_PROFILE, { input }, olaCookie)).fields).toMatchObject([
      { path: "clubIds" },
    ]);
    const player = await t.db.player.findUniqueOrThrow({ where: { id: olaId } });
    expect(player.displayName).toBe("Ola");
  });

  it("rejects a repeated activity and a player without onboarding", async () => {
    const repeated = { ...profileInput(), activities: ["MATCH", "MATCH"] };
    expect((await call(UPDATE_PROFILE, { input: repeated }, olaCookie)).fields).toMatchObject([
      { path: "activities" },
    ]);
    const newcomer = await signInCookie(t, "nowy@example.com");
    expect((await call(UPDATE_PROFILE, { input: profileInput() }, newcomer)).code).toBe(
      "ONBOARDING_REQUIRED",
    );
  });

  it("counts level ratings only for the level they were given against", async () => {
    const slotEnd = new Date(Date.now() - DAY_MS);
    await t.db.invitation.create({
      data: {
        inviterId: olaId,
        inviteeId: kubaId,
        clubId,
        slotStart: new Date(slotEnd.getTime() - 1.5 * HOUR_MS),
        slotEnd,
        status: "ACCEPTED",
        respondedAt: new Date(),
      },
    });
    await requestRatings(t.db);
    const check = await t.db.attendanceCheck.findFirstOrThrow({
      where: { kind: "INVITEE_RATES_INVITER" },
    });
    await call(
      `mutation ($id: ID!) { rateInviter(attendanceCheckId: $id, levelAssessment: CORRECT) { id } }`,
      { id: check.id },
      kubaCookie,
    );
    const ratedFor = async () =>
      (
        await call<{ player: { levelAssessment: { rated: number } } }>(
          LEVEL_RATED,
          { id: olaId },
          kubaCookie,
        )
      ).data?.player.levelAssessment.rated;

    expect(await ratedFor()).toBe(1);
    await call(UPDATE_PROFILE, { input: profileInput() }, olaCookie);
    expect(await ratedFor()).toBe(0);
    await call(UPDATE_PROFILE, { input: { ...profileInput(), level: "C1_B3" } }, olaCookie);
    expect(await ratedFor()).toBe(1);
  });
});

describe("deleteAccount (ACC-06, D-019, D-037, D-093)", () => {
  it("needs the account's name and changes nothing otherwise", async () => {
    const result = await call(DELETE_ACCOUNT, { name: "ola" }, olaCookie);
    expect(result.fields).toMatchObject([{ path: "displayName" }]);
    expect(await t.db.player.findUnique({ where: { id: olaId } })).toMatchObject({
      deletedAt: null,
    });
  });

  it("anonymises the player, cancels games, removes messages and signs out", async () => {
    const [playerAId, playerBId] = [olaId, kubaId].sort();
    await t.db.friendship.create({
      data: { playerAId: playerAId ?? "", playerBId: playerBId ?? "" },
    });
    await call(
      'mutation ($id: ID!) { sendMessage(playerId: $id, body: "Gramy w sobotę?") { id } }',
      { id: kubaId },
      olaCookie,
    );
    const slotStart = new Date(Date.now() + DAY_MS);
    const game = await t.db.invitation.create({
      data: {
        inviterId: kubaId,
        inviteeId: olaId,
        clubId,
        slotStart,
        slotEnd: new Date(slotStart.getTime() + 1.5 * HOUR_MS),
        status: "ACCEPTED",
        respondedAt: new Date(),
      },
    });

    await t.db.profileDescription.create({ data: { playerId: olaId, text: "Gram w środy." } });
    expect((await call(DELETE_ACCOUNT, { name: " Ola " }, olaCookie)).data).toEqual({
      deleteAccount: true,
    });

    expect(await t.db.player.findUniqueOrThrow({ where: { id: olaId } })).toMatchObject({
      displayName: "Usunięte konto",
      email: `deleted-${olaId}@deleted.invalid`,
      level: null,
      activities: [],
    });
    expect(await t.db.invitation.findUniqueOrThrow({ where: { id: game.id } })).toMatchObject({
      status: "CANCELLED",
      reason: "ACCOUNT_CLOSED",
    });
    expect((await t.db.message.findFirstOrThrow()).body).toBeNull();
    expect(await t.db.friendship.count()).toBe(0);
    expect(await t.db.playerClub.count({ where: { playerId: olaId } })).toBe(0);
    expect(await t.db.profileDescription.count({ where: { playerId: olaId } })).toBe(0);
    expect(await isSignedIn(t.app, olaCookie)).toBe(false);
    const signIn = await post(t.app, "/api/auth/sign-in/email", {
      email: "ola@example.com",
      password: PASSWORD,
    });
    expect(signIn.statusCode).toBe(401);
    expect(t.email.sent.at(-1)).toMatchObject({
      to: "ola@example.com",
      subject: "Twoje konto w Pogramy zostało usunięte",
    });
    expect(
      (await call("query ($id: ID!) { player(id: $id) { id } }", { id: olaId }, kubaCookie)).code,
    ).toBe("NOT_FOUND");
  });

  it("never leaves the app without an admin", async () => {
    expect((await call(DELETE_ACCOUNT, { name: "Admin" }, adminCookie)).code).toBe("INVALID_STATE");
  });
});

describe("deletePlayer (ADM-05, D-093)", () => {
  it("lets an admin delete a player, in the log, but never an admin", async () => {
    expect((await call(DELETE_PLAYER, { id: kubaId, name: "Kuba" }, olaCookie)).code).toBe(
      "FORBIDDEN",
    );
    expect((await call(DELETE_PLAYER, { id: adminId, name: "Admin" }, adminCookie)).code).toBe(
      "INVALID_STATE",
    );
    expect(
      (await call(DELETE_PLAYER, { id: kubaId, name: "Ola" }, adminCookie)).fields,
    ).toMatchObject([{ path: "displayName" }]);

    expect((await call(DELETE_PLAYER, { id: kubaId, name: "Kuba" }, adminCookie)).data).toEqual({
      deletePlayer: true,
    });
    expect(await isSignedIn(t.app, kubaCookie)).toBe(false);
    expect(await t.db.adminAction.findFirstOrThrow()).toMatchObject({
      action: "PLAYER_DELETED",
      adminId,
      targetPlayerId: kubaId,
    });
    expect(t.email.sent.at(-1)?.to).toBe("kuba@example.com");
    expect(
      (await call(DELETE_PLAYER, { id: kubaId, name: "Usunięte konto" }, adminCookie)).code,
    ).toBe("NOT_FOUND");
  });
});
