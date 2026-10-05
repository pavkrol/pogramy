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

const ME = `{
  me {
    onboardingCompleted
    profile { displayName preferredSide level playingSince tournamentExperience clubs { name } }
  }
}`;

const COMPLETE_ONBOARDING = `mutation ($input: CompleteOnboardingInput!) {
  completeOnboarding(input: $input) { onboardingCompleted profile { clubs { name } } }
}`;

interface MeData {
  onboardingCompleted: boolean;
  profile: {
    displayName: string;
    preferredSide: string | null;
    level: string | null;
    playingSince: string | null;
    tournamentExperience: string | null;
    clubs: { name: string }[];
  };
}

const club = (name: string, city = "Gdynia", active = true) =>
  t.db.club.create({ data: { name, city, active } });

const validInput = (clubIds: string[]) => ({
  displayName: "Ola",
  preferredSide: "LEFT",
  level: "C1_B3",
  playingSince: "2023-03-01",
  tournamentExperience: "A_FEW_TIMES",
  clubIds,
});

const complete = (cookie: string, input: object) =>
  graphql<{ completeOnboarding: MeData }>(t.app, COMPLETE_ONBOARDING, { input }, cookie);

const me = async (cookie: string) =>
  (await graphql<{ me: MeData }>(t.app, ME, {}, cookie)).data?.me;

describe("clubs (AVL-01)", () => {
  it("lists active clubs without a session, sorted by city and name, optionally for one city", async () => {
    await club("Padbox Stadion", "Gdańsk");
    await club("Gdynia Padel Club");
    await club("Baltic Padel Club");
    await club("Zamknięty klub", "Gdynia", false);

    const all = await graphql<{ clubs: { name: string }[] }>(t.app, "{ clubs { name } }");
    expect(all.data?.clubs.map((c) => c.name)).toEqual([
      "Padbox Stadion",
      "Baltic Padel Club",
      "Gdynia Padel Club",
    ]);

    const gdynia = await graphql<{ clubs: { name: string }[] }>(
      t.app,
      '{ clubs(city: "Gdynia") { name } }',
    );
    expect(gdynia.data?.clubs.map((c) => c.name)).toEqual([
      "Baltic Padel Club",
      "Gdynia Padel Club",
    ]);
  });
});

describe("completeOnboarding (PRO-01, D-024)", () => {
  it("starts with onboarding not completed and the name from sign-up", async () => {
    const cookie = await signInCookie(t, "ola@example.com");
    expect(await me(cookie)).toEqual({
      onboardingCompleted: false,
      profile: {
        displayName: "Gracz",
        preferredSide: null,
        level: null,
        playingSince: null,
        tournamentExperience: null,
        clubs: [],
      },
    });
  });

  it("saves the profile basics and clubs", async () => {
    const cookie = await signInCookie(t, "ola@example.com");
    const gdynia = await club("Gdynia Padel Club");
    const baltic = await club("Baltic Padel Club");

    const response = await complete(cookie, validInput([gdynia.id, baltic.id]));

    expect(response.errors).toBeUndefined();
    expect(await me(cookie)).toEqual({
      onboardingCompleted: true,
      profile: {
        displayName: "Ola",
        preferredSide: "LEFT",
        level: "C1_B3",
        playingSince: "2023-03-01",
        tournamentExperience: "A_FEW_TIMES",
        clubs: [{ name: "Baltic Padel Club" }, { name: "Gdynia Padel Club" }],
      },
    });
  });

  it("can be completed only once", async () => {
    const cookie = await signInCookie(t, "ola@example.com");
    const gdynia = await club("Gdynia Padel Club");
    const baltic = await club("Baltic Padel Club");
    await complete(cookie, validInput([gdynia.id]));

    const second = await complete(cookie, { ...validInput([baltic.id]), displayName: "Inna" });

    expect(second.errors?.[0]?.extensions.code).toBe("INVALID_STATE");
    const profile = (await me(cookie))?.profile;
    expect(profile?.displayName).toBe("Ola");
    expect(profile?.clubs).toEqual([{ name: "Gdynia Padel Club" }]);
  });

  it.each([
    ["an inactive club", async () => [(await club("Zamknięty", "Gdynia", false)).id]],
    ["an unknown club", () => Promise.resolve(["00000000-0000-7000-8000-000000000000"])],
  ])("rejects %s and saves nothing", async (_case, clubIds) => {
    const cookie = await signInCookie(t, "ola@example.com");

    const response = await complete(cookie, validInput(await clubIds()));

    expect(response.errors?.[0]?.extensions).toMatchObject({
      code: "VALIDATION_FAILED",
      fields: [{ path: "clubIds" }],
    });
    expect((await me(cookie))?.onboardingCompleted).toBe(false);
  });

  it.each([
    ["no clubs", { clubIds: [] }, "clubIds"],
    [
      "more than 10 clubs",
      { clubIds: Array.from({ length: 11 }, () => crypto.randomUUID()) },
      "clubIds",
    ],
    ["a repeated club", { clubIds: [crypto.randomUUID()].flatMap((id) => [id, id]) }, "clubIds"],
    ["a one-letter name", { displayName: " O " }, "displayName"],
    [
      "a playing start that is not the first of a month",
      { playingSince: "2023-03-15" },
      "playingSince",
    ],
    ["a playing start in the future", { playingSince: "2999-01-01" }, "playingSince"],
  ])("rejects %s (SR-API-07)", async (_case, override, path) => {
    const cookie = await signInCookie(t, "ola@example.com");
    const gdynia = await club("Gdynia Padel Club");

    const response = await complete(cookie, { ...validInput([gdynia.id]), ...override });

    expect(response.errors?.[0]?.extensions).toMatchObject({
      code: "VALIDATION_FAILED",
      fields: [{ path }],
    });
  });
});
