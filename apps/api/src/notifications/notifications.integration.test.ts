import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  graphql,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
} from "../../test/harness.js";
import { requestRatings } from "../ratings/service.js";
import { deliverNotifications } from "./delivery.js";
import { deleteOldNotifications, remindOfGames } from "./service.js";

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
let clubId: string;

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEB_URL = "http://localhost:5173";
const log = { error: () => undefined };

const onboard = async (email: string, displayName: string) =>
  (
    await t.db.player.update({
      where: { email },
      data: { onboardedAt: new Date(), displayName, clubs: { create: [{ clubId }] } },
    })
  ).id;

const call = async <T>(query: string, variables: Record<string, unknown>, cookie: string) => {
  const response = await graphql<T>(t.app, query, variables, cookie);
  return { data: response.data, code: response.errors?.[0]?.extensions.code };
};

// Ola invites Kuba; `startsIn` from now.
const invitation = (startsIn: number, status: "PENDING" | "ACCEPTED" = "PENDING") => {
  const slotStart = new Date(Date.now() + startsIn);
  return t.db.invitation.create({
    data: {
      inviterId: olaId,
      inviteeId: kubaId,
      clubId,
      slotStart,
      slotEnd: new Date(slotStart.getTime() + 1.5 * HOUR_MS),
      status,
    },
  });
};

const LIST = `{ notifications { id event isRead player { displayName } invitation { id } reportedAt } me { hasUnreadNotifications } }`;
interface Listed {
  notifications: {
    id: string;
    event: string;
    isRead: boolean;
    player: { displayName: string } | null;
  }[];
  me: { hasUnreadNotifications: boolean };
}
const listOf = async (cookie: string) => (await call<Listed>(LIST, {}, cookie)).data;
const eventsOf = async (cookie: string) =>
  (await listOf(cookie))?.notifications.map((item) => item.event);

const ACCEPT = `mutation ($id: ID!) { acceptInvitation(id: $id) { id } }`;
const DECLINE = `mutation ($id: ID!) { declineInvitation(id: $id) { id } }`;
const CANCEL = `mutation ($id: ID!) { cancelInvitation(id: $id) { id } }`;
const SEND_MESSAGE = `mutation ($id: ID!, $body: String!) { sendMessage(playerId: $id, body: $body) { id } }`;
const deliver = (now = new Date()) => deliverNotifications(t.db, t.email, WEB_URL, log, now);

beforeEach(async () => {
  clubId = (await t.db.club.create({ data: { name: "Kortownia", city: "Gdynia" } })).id;
  olaCookie = await signInCookie(t, "ola@example.com");
  olaId = await onboard("ola@example.com", "Ola");
  kubaCookie = await signInCookie(t, "kuba@example.com");
  kubaId = await onboard("kuba@example.com", "Kuba");
  t.email.sent.length = 0;
});

describe("notifications in the app (D-096)", () => {
  it("tells the other party about each change of an invitation", async () => {
    const first = await invitation(DAY_MS);
    const second = await invitation(2 * DAY_MS);
    await call(ACCEPT, { id: first.id }, kubaCookie);
    await call(DECLINE, { id: second.id }, kubaCookie);
    await call(CANCEL, { id: first.id }, kubaCookie);

    expect(await eventsOf(olaCookie)).toEqual([
      "GAME_CANCELLED",
      "INVITATION_DECLINED",
      "INVITATION_ACCEPTED",
    ]);
    expect(await eventsOf(kubaCookie)).toEqual([]);
    const list = await listOf(olaCookie);
    expect(list?.notifications[0]).toMatchObject({
      isRead: false,
      player: { displayName: "Kuba" },
    });
    expect(list?.me.hasUnreadNotifications).toBe(true);
  });

  it("marks only the viewer's own notifications as read", async () => {
    const game = await invitation(DAY_MS);
    await call(ACCEPT, { id: game.id }, kubaCookie);
    const [item] = (await listOf(olaCookie))?.notifications ?? [];
    const MARK = `mutation ($ids: [ID!]) { markNotificationsRead(ids: $ids) }`;

    await call(MARK, { ids: [item?.id] }, kubaCookie);
    expect((await listOf(olaCookie))?.me.hasUnreadNotifications).toBe(true);
    await call(MARK, {}, olaCookie);
    expect((await listOf(olaCookie))?.me.hasUnreadNotifications).toBe(false);
  });

  it("lists a rating request and a no-show, without emails", async () => {
    await invitation(-2 * HOUR_MS, "ACCEPTED");
    await requestRatings(t.db);
    await requestRatings(t.db);
    const check = await t.db.attendanceCheck.findFirstOrThrow({
      where: { kind: "INVITER_RATES_INVITEE" },
    });
    await call(
      `mutation ($id: ID!) { rateInvitee(attendanceCheckId: $id, attended: false) { id } }`,
      { id: check.id },
      olaCookie,
    );

    expect(await eventsOf(kubaCookie)).toEqual(["MARKED_ABSENT", "RATING_REQUEST"]);
    expect(await eventsOf(olaCookie)).toEqual(["RATING_REQUEST"]);
    expect(await deliver()).toBe(0);
  });

  it("is deleted after 30 days", async () => {
    const game = await invitation(DAY_MS);
    await call(ACCEPT, { id: game.id }, kubaCookie);
    expect(await deleteOldNotifications(t.db, new Date(Date.now() + 29 * DAY_MS))).toBe(0);
    expect(await deleteOldNotifications(t.db, new Date(Date.now() + 31 * DAY_MS))).toBe(1);
  });
});

describe("notification emails (D-044, D-052, D-096)", () => {
  it("sends an accepted invitation once, with the player, the slot and the club", async () => {
    const game = await invitation(DAY_MS);
    await call(ACCEPT, { id: game.id }, kubaCookie);

    expect(await deliver()).toBe(1);
    expect(await deliver()).toBe(0);
    expect(t.email.sent).toHaveLength(1);
    expect(t.email.sent[0]).toMatchObject({ to: "ola@example.com" });
    expect(t.email.sent[0]?.subject).toContain("Zaproszenie przyjęte");
    expect(t.email.sent[0]?.text).toContain("Gracz: Kuba");
    expect(t.email.sent[0]?.text).toContain("Klub: Kortownia");
  });

  it("skips a type the recipient turned off, but still lists it", async () => {
    const SET = `mutation { setNotificationEnabled(type: INVITATION_ANSWERED, enabled: false) { type enabled } }`;
    const settings = await call<{ setNotificationEnabled: { type: string; enabled: boolean }[] }>(
      SET,
      {},
      olaCookie,
    );
    expect(settings.data?.setNotificationEnabled).toContainEqual({
      type: "INVITATION_ANSWERED",
      enabled: false,
    });
    expect(
      (
        await call(
          `mutation { setNotificationEnabled(type: RATING_REQUEST, enabled: false) { type } }`,
          {},
          olaCookie,
        )
      ).code,
    ).toBe("VALIDATION_FAILED");

    const game = await invitation(DAY_MS);
    await call(ACCEPT, { id: game.id }, kubaCookie);
    expect(await deliver()).toBe(0);
    expect(await eventsOf(olaCookie)).toEqual(["INVITATION_ACCEPTED"]);
  });

  it("tries a failed email again later and gives up after five tries", async () => {
    const game = await invitation(30 * DAY_MS);
    await call(ACCEPT, { id: game.id }, kubaCookie);
    const failing = { send: () => Promise.reject(new Error("down")) };
    let now = new Date();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await deliverNotifications(t.db, failing, WEB_URL, log, now);
      now = new Date(now.getTime() + DAY_MS);
    }
    expect(await t.db.notification.findFirstOrThrow()).toMatchObject({
      emailAttempts: 5,
      emailDueAt: null,
      emailSentAt: null,
    });
  });

  it("emails one preview for messages still unread after ten minutes", async () => {
    await call(SEND_MESSAGE, { id: kubaId, body: "Gramy w sobotę?" }, olaCookie);
    await call(SEND_MESSAGE, { id: kubaId, body: "O 10 na Kortowni" }, olaCookie);

    expect(await deliver()).toBe(0);
    expect(await deliver(new Date(Date.now() + 11 * MINUTE_MS))).toBe(1);
    expect(t.email.sent[0]).toMatchObject({ to: "kuba@example.com" });
    expect(t.email.sent[0]?.text).toContain("Ola: O 10 na Kortowni");
    expect(t.email.sent[0]?.text).toContain(`${WEB_URL}/messages/${olaId}`);
    expect(await eventsOf(kubaCookie)).toEqual([]);
  });

  it("sends no message email once the conversation was read", async () => {
    await call(SEND_MESSAGE, { id: kubaId, body: "Gramy w sobotę?" }, olaCookie);
    await call(
      `mutation ($id: ID!) { markConversationRead(playerId: $id) }`,
      { id: olaId },
      kubaCookie,
    );
    expect(await deliver(new Date(Date.now() + 11 * MINUTE_MS))).toBe(0);
  });

  it("reminds both players two hours before the game, once (SYS-02)", async () => {
    await invitation(2 * HOUR_MS, "ACCEPTED");
    await invitation(5 * HOUR_MS, "ACCEPTED");
    expect(await remindOfGames(t.db)).toBe(2);
    expect(await remindOfGames(t.db)).toBe(0);
    expect(await deliver()).toBe(2);
    expect(t.email.sent.map((email) => email.to).sort()).toEqual([
      "kuba@example.com",
      "ola@example.com",
    ]);
    expect(t.email.sent[0]?.subject).toContain("Gra za 2 godziny");
  });
});
