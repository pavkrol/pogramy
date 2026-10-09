import { warsawDate } from "@pogramy/validation";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  graphql,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
} from "../../test/harness.js";

let t: TestApp;

beforeAll(async () => {
  t = await startApp();
});

afterEach(async () => {
  t.email.sent.length = 0;
  await resetDatabase(t.db);
});

afterAll(async () => {
  await t.app.close();
});

const AVAILABILITY = `
  clubs { name }
  recurringWindows { id weekday start end }
  oneOffWindows { id date start end }
`;

interface AvailabilityData {
  clubs: { name: string }[];
  recurringWindows: { id: string; weekday: number; start: string; end: string }[];
  oneOffWindows: { id: string; date: string; start: string; end: string }[];
}

const SAVE_RECURRING = `mutation ($input: SaveRecurringWindowsInput!) {
  saveRecurringWindows(input: $input) { ${AVAILABILITY} }
}`;
const DELETE_RECURRING = `mutation ($ids: [ID!]!) { deleteRecurringWindows(ids: $ids) { ${AVAILABILITY} } }`;
const SAVE_ONE_OFF = `mutation ($input: SaveOneOffWindowInput!) {
  saveOneOffWindow(input: $input) { ${AVAILABILITY} }
}`;
const DELETE_ONE_OFF = `mutation ($id: ID!) { deleteOneOffWindow(id: $id) { ${AVAILABILITY} } }`;
const SET_CLUBS = `mutation ($clubIds: [ID!]!) { setMyClubs(clubIds: $clubIds) { ${AVAILABILITY} } }`;
const ME = `{ me { availability { ${AVAILABILITY} } } }`;

const onboardedCookie = async (email: string) => {
  const cookie = await signInCookie(t, email);
  await t.db.player.update({ where: { email }, data: { onboardedAt: new Date() } });
  return cookie;
};

const run = async (
  cookie: string,
  query: string,
  variables: Record<string, unknown>,
  field: string,
) => {
  const response = await graphql<Record<string, AvailabilityData>>(t.app, query, variables, cookie);
  return { data: response.data?.[field], errors: response.errors };
};

const saveRecurring = (cookie: string, input: Record<string, unknown>) =>
  run(cookie, SAVE_RECURRING, { input }, "saveRecurringWindows");

const saveOneOff = (cookie: string, input: Record<string, unknown>) =>
  run(cookie, SAVE_ONE_OFF, { input }, "saveOneOffWindow");

const dayFromToday = (days: number) => {
  const date = new Date(`${warsawDate()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const hours = (windows: { start: string; end: string }[]) =>
  windows.map((window) => `${window.start}–${window.end}`);

describe("recurring windows (AVL-03, D-068)", () => {
  it("requires a completed onboarding", async () => {
    const cookie = await signInCookie(t, "ola@example.com");
    const { errors } = await saveRecurring(cookie, { weekdays: [2], start: "18:00", end: "21:00" });
    expect(errors?.[0]?.extensions.code).toBe("ONBOARDING_REQUIRED");
  });

  it("saves the same hours on several weekdays, listed by weekday", async () => {
    const cookie = await onboardedCookie("ola@example.com");
    const { data } = await saveRecurring(cookie, {
      weekdays: [4, 2],
      start: "18:00",
      end: "21:00",
    });
    expect(data?.recurringWindows.map((w) => [w.weekday, w.start, w.end])).toEqual([
      [2, "18:00", "21:00"],
      [4, "18:00", "21:00"],
    ]);
  });

  it("merges overlapping and touching windows on a day, keeps separate ones", async () => {
    const cookie = await onboardedCookie("ola@example.com");
    await saveRecurring(cookie, { weekdays: [6], start: "09:00", end: "11:00" });
    await saveRecurring(cookie, { weekdays: [6], start: "18:00", end: "20:00" });
    await saveRecurring(cookie, { weekdays: [6], start: "19:00", end: "21:00" });
    const { data } = await saveRecurring(cookie, { weekdays: [6], start: "11:00", end: "12:00" });
    expect(hours(data?.recurringWindows ?? [])).toEqual(["09:00–12:00", "18:00–21:00"]);
  });

  it("replaces a group of days when editing", async () => {
    const cookie = await onboardedCookie("ola@example.com");
    const saved = await saveRecurring(cookie, { weekdays: [2, 4], start: "18:00", end: "21:00" });
    const ids = saved.data?.recurringWindows.map((w) => w.id);
    const { data } = await saveRecurring(cookie, {
      weekdays: [2, 3],
      start: "19:00",
      end: "22:00",
      replaceWindowIds: ids,
    });
    expect(data?.recurringWindows.map((w) => [w.weekday, w.start, w.end])).toEqual([
      [2, "19:00", "22:00"],
      [3, "19:00", "22:00"],
    ]);
  });

  it("deletes a group of days", async () => {
    const cookie = await onboardedCookie("ola@example.com");
    await saveRecurring(cookie, { weekdays: [6], start: "09:00", end: "13:00" });
    const saved = await saveRecurring(cookie, { weekdays: [2, 4], start: "18:00", end: "21:00" });
    const ids = saved.data?.recurringWindows.filter((w) => w.weekday !== 6).map((w) => w.id);
    const { data } = await run(cookie, DELETE_RECURRING, { ids }, "deleteRecurringWindows");
    expect(data?.recurringWindows.map((w) => w.weekday)).toEqual([6]);
  });

  it("treats another player's window as unknown and changes nothing (SR-AUTHZ-06)", async () => {
    const ola = await onboardedCookie("ola@example.com");
    const kuba = await onboardedCookie("kuba@example.com");
    const saved = await saveRecurring(ola, { weekdays: [2], start: "18:00", end: "21:00" });
    const ids = saved.data?.recurringWindows.map((w) => w.id);

    const replaced = await saveRecurring(kuba, {
      weekdays: [3],
      start: "10:00",
      end: "12:00",
      replaceWindowIds: ids,
    });
    expect(replaced.errors?.[0]?.extensions.code).toBe("NOT_FOUND");
    const deleted = await run(kuba, DELETE_RECURRING, { ids }, "deleteRecurringWindows");
    expect(deleted.errors?.[0]?.extensions.code).toBe("NOT_FOUND");

    const kubas = await graphql<{ me: { availability: AvailabilityData } }>(t.app, ME, {}, kuba);
    expect(kubas.data?.me.availability.recurringWindows).toEqual([]);
    const olas = await graphql<{ me: { availability: AvailabilityData } }>(t.app, ME, {}, ola);
    expect(hours(olas.data?.me.availability.recurringWindows ?? [])).toEqual(["18:00–21:00"]);
  });

  it.each([
    ["shorter than an hour", { weekdays: [2], start: "18:00", end: "18:30" }, "end"],
    ["off the 30-minute step", { weekdays: [2], start: "18:15", end: "21:00" }, "start"],
    ["before 6:00", { weekdays: [2], start: "05:30", end: "08:00" }, "start"],
    ["no weekday", { weekdays: [], start: "18:00", end: "21:00" }, "weekdays"],
    ["a repeated weekday", { weekdays: [2, 2], start: "18:00", end: "21:00" }, "weekdays"],
    ["an unknown weekday", { weekdays: [8], start: "18:00", end: "21:00" }, "weekdays.0"],
  ])("rejects %s (SR-API-07)", async (_case, input, path) => {
    const cookie = await onboardedCookie("ola@example.com");
    const { errors } = await saveRecurring(cookie, input);
    expect(errors?.[0]?.extensions).toMatchObject({
      code: "VALIDATION_FAILED",
      fields: [{ path }],
    });
  });
});

describe("one-off windows (AVL-04, D-068)", () => {
  it("lists only today and later, and merges overlaps on the same day", async () => {
    const cookie = await onboardedCookie("ola@example.com");
    const player = await t.db.player.findUniqueOrThrow({ where: { email: "ola@example.com" } });
    await t.db.oneOffWindow.create({
      data: {
        playerId: player.id,
        date: new Date(`${dayFromToday(-1)}T00:00:00Z`),
        startMinute: 600,
        endMinute: 720,
      },
    });
    const tomorrow = dayFromToday(1);
    await saveOneOff(cookie, { date: tomorrow, start: "10:00", end: "12:00" });
    const { data } = await saveOneOff(cookie, { date: tomorrow, start: "11:30", end: "14:00" });
    expect(data?.oneOffWindows.map((w) => [w.date, w.start, w.end])).toEqual([
      [tomorrow, "10:00", "14:00"],
    ]);
  });

  it("replaces and deletes a window", async () => {
    const cookie = await onboardedCookie("ola@example.com");
    const saved = await saveOneOff(cookie, { date: dayFromToday(2), start: "10:00", end: "12:00" });
    const id = saved.data?.oneOffWindows[0]?.id;
    const replaced = await saveOneOff(cookie, {
      date: dayFromToday(3),
      start: "18:00",
      end: "20:00",
      replaceWindowId: id,
    });
    expect(replaced.data?.oneOffWindows.map((w) => w.date)).toEqual([dayFromToday(3)]);
    const newId = replaced.data?.oneOffWindows[0]?.id;
    const { data } = await run(cookie, DELETE_ONE_OFF, { id: newId }, "deleteOneOffWindow");
    expect(data?.oneOffWindows).toEqual([]);
  });

  it.each([
    ["a past day", { date: dayFromToday(-1), start: "10:00", end: "12:00" }, "date"],
    ["more than a year ahead", { date: dayFromToday(400), start: "10:00", end: "12:00" }, "date"],
    ["shorter than an hour", { date: dayFromToday(1), start: "10:00", end: "10:30" }, "end"],
  ])("rejects %s (SR-API-07)", async (_case, input, path) => {
    const cookie = await onboardedCookie("ola@example.com");
    const { errors } = await saveOneOff(cookie, input);
    expect(errors?.[0]?.extensions).toMatchObject({
      code: "VALIDATION_FAILED",
      fields: [{ path }],
    });
  });
});

describe("setMyClubs (AVL-01, D-064)", () => {
  it("replaces the declared clubs", async () => {
    const cookie = await onboardedCookie("ola@example.com");
    const player = await t.db.player.findUniqueOrThrow({ where: { email: "ola@example.com" } });
    const old = await t.db.club.create({ data: { name: "Kortownia", city: "Gdańsk" } });
    const baltic = await t.db.club.create({ data: { name: "Baltic Padel Club", city: "Gdynia" } });
    const zatoka = await t.db.club.create({ data: { name: "Zatoka Padla", city: "Gdańsk" } });
    await t.db.playerClub.create({ data: { playerId: player.id, clubId: old.id } });

    const { data } = await run(
      cookie,
      SET_CLUBS,
      { clubIds: [zatoka.id, baltic.id] },
      "setMyClubs",
    );
    expect(data?.clubs.map((club) => club.name)).toEqual(["Baltic Padel Club", "Zatoka Padla"]);
  });

  it("rejects an inactive club and keeps the current ones", async () => {
    const cookie = await onboardedCookie("ola@example.com");
    const player = await t.db.player.findUniqueOrThrow({ where: { email: "ola@example.com" } });
    const current = await t.db.club.create({ data: { name: "Kortownia", city: "Gdańsk" } });
    const closed = await t.db.club.create({
      data: { name: "Zamknięty", city: "Gdańsk", active: false },
    });
    await t.db.playerClub.create({ data: { playerId: player.id, clubId: current.id } });

    const { errors } = await run(cookie, SET_CLUBS, { clubIds: [closed.id] }, "setMyClubs");
    expect(errors?.[0]?.extensions).toMatchObject({
      code: "VALIDATION_FAILED",
      fields: [{ path: "clubIds" }],
    });
    const me = await graphql<{ me: { availability: AvailabilityData } }>(t.app, ME, {}, cookie);
    expect(me.data?.me.availability.clubs).toEqual([{ name: "Kortownia" }]);
  });
});
