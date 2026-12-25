import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  graphql,
  resetDatabase,
  sessionCookie,
  signInCookie,
  startApp,
  type TestApp,
  WEB_URL,
} from "../../test/harness.js";
import { DEMO_ACCOUNT_EMAIL } from "./constants.js";
import { deleteOldDemoEvents } from "./events.js";
import { DEMO_SESSION_PATH } from "./routes.js";
import { resetDemoWorld } from "./world.js";

const DEMO_PASSWORD = "demo-password-for-integration-tests-only";

let t: TestApp;
let demoCookie: string;
let olaCookie: string;
let olaId: string;

const call = async <T>(query: string, variables: Record<string, unknown>, cookie: string) => {
  const response = await graphql<T>(t.app, query, variables, cookie);
  return { data: response.data, code: response.errors?.[0]?.extensions.code };
};

const demoPlayerId = async (displayName: string) =>
  (
    await t.db.player.findFirstOrThrow({
      where: { isDemo: true, displayName },
      select: { id: true },
    })
  ).id;

const signInToDemo = (origin = WEB_URL) =>
  t.app.inject({ method: "POST", url: DEMO_SESSION_PATH, headers: { origin } });

const CLUB_PLAYERS = `query { clubPlayers(input: {}) { player { id displayName } } }`;
const FRIENDS = `query { me { isDemo friends { displayName } } }`;

beforeAll(async () => {
  t = await startApp({ DEMO_PASSWORD });
});

beforeEach(async () => {
  await t.db.club.createMany({
    data: ["Interpadel", "Loba Padel", "Toro Padel"].map((name) => ({ name, city: "Warszawa" })),
  });
  await resetDemoWorld(t.db, t.storage, DEMO_PASSWORD);
  demoCookie = sessionCookie(await signInToDemo());

  olaCookie = await signInCookie(t, "ola@example.com");
  const interpadel = await t.db.club.findFirstOrThrow({ where: { name: "Interpadel" } });
  olaId = (
    await t.db.player.update({
      where: { email: "ola@example.com" },
      data: {
        onboardedAt: new Date(),
        displayName: "Ola",
        level: "C1_B3",
        clubs: { create: [{ clubId: interpadel.id }] },
      },
    })
  ).id;
});

afterEach(async () => {
  await resetDatabase(t.db);
});

afterAll(async () => {
  await t.app.close();
});

describe("demo account (D-106)", () => {
  it("signs in only from the web app", async () => {
    expect((await signInToDemo()).statusCode).toBe(204);
    expect((await signInToDemo("https://elsewhere.example")).statusCode).toBe(403);
    const me = await call<{ me: { isDemo: boolean } }>(FRIENDS, {}, demoCookie);
    expect(me.data?.me.isDemo).toBe(true);
  });

  it("is off without DEMO_PASSWORD", async () => {
    const plain = await startApp();
    try {
      const response = await plain.app.inject({
        method: "POST",
        url: DEMO_SESSION_PATH,
        headers: { origin: WEB_URL },
      });
      expect(response.statusCode).toBe(404);
    } finally {
      await plain.app.close();
    }
  });

  it("brings the world back to its start on reset", async () => {
    const kubaId = await demoPlayerId("Kuba");
    await call(`mutation ($id: ID!) { removeFriend(playerId: $id) }`, { id: kubaId }, demoCookie);
    const before = await call<{ me: { friends: unknown[] } }>(FRIENDS, {}, demoCookie);
    expect(before.data?.me.friends).toHaveLength(1);

    await resetDemoWorld(t.db, t.storage, DEMO_PASSWORD);

    const after = await call<{ me: { friends: { displayName: string }[] } }>(
      FRIENDS,
      {},
      sessionCookie(await signInToDemo()),
    );
    expect(after.data?.me.friends.map((friend) => friend.displayName)).toEqual(["Ania", "Kuba"]);
    expect(await t.db.player.count({ where: { isDemo: true } })).toBe(8);
  });

  it("signs visitors out on reset, but not real players", async () => {
    await resetDemoWorld(t.db, t.storage, DEMO_PASSWORD);

    expect((await call(FRIENDS, {}, demoCookie)).code).toBe("UNAUTHENTICATED");
    const ola = await call<{ me: { isDemo: boolean } }>(FRIENDS, {}, olaCookie);
    expect(ola.data?.me.isDemo).toBe(false);
  });

  it("puts the games on days counted from the reset", async () => {
    const now = new Date("2026-12-14T10:00:00Z");
    await resetDemoWorld(t.db, t.storage, DEMO_PASSWORD, now);
    const received = await t.db.invitation.findFirstOrThrow({
      where: { status: "PENDING", invitee: { email: DEMO_ACCOUNT_EMAIL } },
    });
    expect(received.slotStart.toISOString()).toBe("2026-12-15T18:00:00.000Z");
  });

  it("never deletes the demo account", async () => {
    const result = await call(
      `mutation { deleteAccount(displayName: "Alex") }`,
      {},
      sessionCookie(await signInToDemo()),
    );
    expect(result.code).toBe("FORBIDDEN");
  });

  it("keeps the demo world and real players apart", async () => {
    const realView = await call<{ clubPlayers: { player: { displayName: string } }[] }>(
      CLUB_PLAYERS,
      {},
      olaCookie,
    );
    expect(realView.data?.clubPlayers).toEqual([]);
    const demoView = await call<{ clubPlayers: { player: { displayName: string } }[] }>(
      CLUB_PLAYERS,
      {},
      demoCookie,
    );
    expect(demoView.data?.clubPlayers.map((item) => item.player.displayName)).not.toContain("Ola");

    const martaId = await demoPlayerId("Marta");
    const profile = await call<{ player: unknown }>(
      `query ($id: ID!) { player(id: $id) { id } }`,
      { id: martaId },
      olaCookie,
    );
    expect(profile.data?.player).toBeNull();
    const olaProfile = await call<{ player: unknown }>(
      `query ($id: ID!) { player(id: $id) { id } }`,
      { id: olaId },
      demoCookie,
    );
    expect(olaProfile.data?.player).toBeNull();

    const request = await call(
      `mutation ($id: ID!) { sendFriendRequest(playerId: $id) { id } }`,
      { id: olaId },
      demoCookie,
    );
    expect(request.code).toBe("NOT_FOUND");
    const follow = await call(
      `mutation ($id: ID!) { follow(playerId: $id) { id } }`,
      { id: martaId },
      olaCookie,
    );
    expect(follow.code).toBe("NOT_FOUND");
    const message = await call(
      `mutation ($id: ID!) { sendMessage(playerId: $id, body: "Hej") { id } }`,
      { id: olaId },
      demoCookie,
    );
    expect(message.code).toBe("NOT_FOUND");
  });
});

describe("demo activity log (D-112, ADM-10)", () => {
  const REMOVE_FRIEND = `mutation ($id: ID!) { removeFriend(playerId: $id) }`;
  const VISITS = `query { adminDemoVisits { total items { id actionCount rejectedCount } } }`;
  const VISIT = `query ($id: ID!) { adminDemoVisit(id: $id) { kind operation errorCode } }`;

  const listEvents = () =>
    t.db.demoEvent.findMany({
      orderBy: { createdAt: "asc" },
      select: { visitId: true, kind: true, operation: true, errorCode: true },
    });

  it("records the sign-in and each mutation with its result, nothing else", async () => {
    await call(REMOVE_FRIEND, { id: await demoPlayerId("Kuba") }, demoCookie);
    await call(REMOVE_FRIEND, { id: "not-a-player" }, demoCookie);
    await call(FRIENDS, {}, demoCookie);
    await call(REMOVE_FRIEND, { id: await demoPlayerId("Kuba") }, olaCookie);

    await expect.poll(async () => (await listEvents()).length).toBe(3);
    const [signIn, removed, rejected] = await listEvents();
    expect(signIn).toMatchObject({ kind: "SIGN_IN", operation: null, errorCode: null });
    expect(removed).toMatchObject({ kind: "MUTATION", operation: "removeFriend", errorCode: null });
    expect(rejected).toMatchObject({ operation: "removeFriend", errorCode: "VALIDATION_FAILED" });
    expect(new Set((await listEvents()).map((event) => event.visitId)).size).toBe(1);
  });

  it("starts a new visit with every sign-in and survives the reset", async () => {
    await signInToDemo();
    await expect.poll(async () => (await listEvents()).length).toBe(2);
    await resetDemoWorld(t.db, t.storage, DEMO_PASSWORD);
    expect(new Set((await listEvents()).map((event) => event.visitId)).size).toBe(2);
  });

  it("shows the visits to an admin only", async () => {
    await call(REMOVE_FRIEND, { id: "not-a-player" }, demoCookie);
    await expect.poll(async () => (await listEvents()).length).toBe(2);

    expect((await call(VISITS, {}, olaCookie)).code).toBe("FORBIDDEN");
    await t.db.player.update({ where: { id: olaId }, data: { role: "ADMIN" } });
    const visits = await call<{
      adminDemoVisits: { total: number; items: { id: string }[] };
    }>(VISITS, {}, olaCookie);
    expect(visits.data?.adminDemoVisits).toMatchObject({
      total: 1,
      items: [{ actionCount: 1, rejectedCount: 1 }],
    });
    const id = visits.data?.adminDemoVisits.items[0]?.id;
    const visit = await call<{ adminDemoVisit: unknown[] }>(VISIT, { id }, olaCookie);
    expect(visit.data?.adminDemoVisit).toEqual([
      { kind: "SIGN_IN", operation: null, errorCode: null },
      { kind: "MUTATION", operation: "removeFriend", errorCode: "VALIDATION_FAILED" },
    ]);
  });

  it("deletes events after 30 days", async () => {
    await expect.poll(async () => (await listEvents()).length).toBe(1);
    const day = 24 * 60 * 60 * 1000;
    expect(await deleteOldDemoEvents(t.db, new Date(Date.now() + 29 * day))).toBe(0);
    expect(await deleteOldDemoEvents(t.db, new Date(Date.now() + 31 * day))).toBe(1);
  });
});
