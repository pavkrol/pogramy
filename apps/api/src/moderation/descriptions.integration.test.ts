import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  graphql,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
} from "../../test/harness.js";
import { type CheckResult, MemoryContentChecker } from "./checker.js";
import {
  checkDescriptions,
  MAX_CHECK_ATTEMPTS,
  MAX_DESCRIPTION_CHANGES_PER_DAY,
} from "./descriptions.js";

let t: TestApp;
let checker: MemoryContentChecker;
let olaCookie: string;
let olaId: string;
let kubaCookie: string;
let adminCookie: string;
let clubId: string;

beforeAll(async () => {
  t = await startApp();
});

afterAll(async () => {
  await t.app.close();
});

beforeEach(async () => {
  checker = new MemoryContentChecker();
  olaCookie = await signInCookie(t, "ola@example.com");
  kubaCookie = await signInCookie(t, "kuba@example.com");
  adminCookie = await signInCookie(t, "admin@example.com");
  clubId = (await t.db.club.create({ data: { name: "Interpadel", city: "Warszawa" } })).id;
  const onboard = (email: string, displayName: string) =>
    t.db.player.update({
      where: { email },
      data: { displayName, onboardedAt: new Date(), clubs: { create: [{ clubId }] } },
    });
  olaId = (await onboard("ola@example.com", "Ola")).id;
  await onboard("kuba@example.com", "Kuba");
  await t.db.player.update({ where: { email: "admin@example.com" }, data: { role: "ADMIN" } });
});

afterEach(async () => {
  await resetDatabase(t.db);
});

const call = async <T>(query: string, variables: Record<string, unknown>, cookie: string) => {
  const response = await graphql<T>(t.app, query, variables, cookie);
  return { data: response.data, code: response.errors?.[0]?.extensions.code };
};

const UPDATE = `mutation ($input: UpdateProfileInput!) { updateProfile(input: $input) { id } }`;
const saveBio = (bio: string, cookie = olaCookie) =>
  call(
    UPDATE,
    {
      input: {
        displayName: "Ola",
        preferredSide: "LEFT",
        level: "C1_B3",
        playingSince: "2020-01-01",
        activities: [],
        bio,
        clubIds: [clubId],
      },
    },
    cookie,
  );

interface Review {
  status: string;
  text: string;
  rejectedCategory: string | null;
  canRequestReview: boolean;
}
const REVIEW = `query { me { descriptionReview { status text rejectedCategory canRequestReview } } }`;
const reviewOf = async (cookie = olaCookie) =>
  (await call<{ me: { descriptionReview: Review | null } }>(REVIEW, {}, cookie)).data?.me
    .descriptionReview;

const PROFILE = `query ($id: ID!) { player(id: $id) { bio } }`;
const shownBio = async () =>
  (await call<{ player: { bio: string | null } }>(PROFILE, { id: olaId }, kubaCookie)).data?.player
    .bio;

interface AdminDescription {
  id: string;
  text: string;
  checkDecision: string | null;
  checkReason: string | null;
  reviewRequestedAt: string | null;
}
const ADMIN_LIST = `query ($filter: DescriptionFilter) {
  adminDescriptions(filter: $filter) { total items { id text checkDecision checkReason reviewRequestedAt } }
}`;
const adminList = async (filter = "TO_REVIEW") =>
  (
    await call<{ adminDescriptions: { total: number; items: AdminDescription[] } }>(
      ADMIN_LIST,
      { filter },
      adminCookie,
    )
  ).data?.adminDescriptions;

const runCheck = (result: CheckResult | Error, withChecker = true) => {
  checker.next = result;
  return checkDescriptions(t.db, withChecker ? checker : null, t.app.log);
};

const reject = (categories: CheckResult["categories"]): CheckResult => ({
  decision: "REJECT",
  categories,
  reason: "Vulgar word.",
});

describe("profile description check (D-105)", () => {
  it("shows a new description to others only after the model allows it", async () => {
    await t.db.player.update({ where: { id: olaId }, data: { bio: "Gram rano." } });
    expect((await saveBio("Gram w środy wieczorem.")).code).toBeUndefined();

    expect(await reviewOf()).toEqual({
      status: "PENDING",
      text: "Gram w środy wieczorem.",
      rejectedCategory: null,
      canRequestReview: false,
    });
    expect(await shownBio()).toBe("Gram rano.");

    expect(await runCheck({ decision: "ALLOW", categories: [], reason: "Fine." })).toBe(1);
    expect(checker.checked).toEqual(["Gram w środy wieczorem."]);
    expect(await reviewOf()).toBeNull();
    expect(await shownBio()).toBe("Gram w środy wieczorem.");
  });

  it("checks a text once, however often the profile is saved", async () => {
    await saveBio("Szukam pary na sobotę.");
    await runCheck(reject(["VULGAR"]));
    await saveBio("Szukam pary na sobotę.");

    expect(await runCheck({ decision: "ALLOW", categories: [], reason: "Fine." })).toBe(0);
    expect((await reviewOf())?.status).toBe("REJECTED");
  });

  it("removes the description at once when it is cleared", async () => {
    await t.db.player.update({ where: { id: olaId }, data: { bio: "Gram rano." } });
    await saveBio("Nowy opis.");
    await saveBio("");

    expect(await reviewOf()).toBeNull();
    expect(await shownBio()).toBeNull();
  });

  it("refuses contact data before the model sees it", async () => {
    for (const bio of [
      "Pisz: ola@example.com",
      "Tel. 600 100 200",
      "www.padel.pl",
      "Zobacz ola.pl",
    ]) {
      expect((await saveBio(bio)).code).toBe("VALIDATION_FAILED");
    }
    expect((await saveBio("Gram od 2015 roku, 19:00-21:00.")).code).toBeUndefined();
  });

  it(`allows ${MAX_DESCRIPTION_CHANGES_PER_DAY} changes a day`, async () => {
    for (let change = 1; change <= MAX_DESCRIPTION_CHANGES_PER_DAY; change += 1) {
      expect((await saveBio(`Wersja ${change}.`)).code).toBeUndefined();
    }
    expect((await saveBio("Jeszcze jedna.")).code).toBe("RATE_LIMITED");
  });

  it("shows the owner the category of a rejection and lets them ask a person once", async () => {
    await saveBio("Brzydkie słowo.");
    await runCheck(reject(["VULGAR", "HARASSMENT"]));

    expect(await reviewOf()).toEqual({
      status: "REJECTED",
      text: "Brzydkie słowo.",
      rejectedCategory: "VULGAR",
      canRequestReview: true,
    });
    expect((await adminList("REJECTED_BY_MODEL"))?.items[0]?.checkReason).toBe("Vulgar word.");

    const REQUEST = `mutation { requestDescriptionReview { id } }`;
    expect((await call(REQUEST, {}, olaCookie)).code).toBeUndefined();
    expect((await call(REQUEST, {}, olaCookie)).code).toBe("INVALID_STATE");
    const queue = await adminList();
    expect(queue?.total).toBe(1);
    expect(queue?.items[0]?.reviewRequestedAt).not.toBeNull();

    const APPROVE = `mutation ($id: ID!) { approveDescription(id: $id) }`;
    expect((await call(APPROVE, { id: queue?.items[0]?.id }, adminCookie)).code).toBeUndefined();
    expect(await shownBio()).toBe("Brzydkie słowo.");
    expect(await reviewOf()).toBeNull();
    const action = await t.db.adminAction.findFirst({ where: { targetPlayerId: olaId } });
    expect(action?.action).toBe("DESCRIPTION_APPROVED");
  });

  it("sends unclear descriptions to the admin, who rejects them with a category", async () => {
    await saveBio("Dwuznaczny tekst.");
    await runCheck({ decision: "REVIEW", categories: ["OTHER"], reason: "Unclear." });

    const ALERTS = `query { me { adminAlerts { descriptionsToReview } } }`;
    const alerts = await call<{ me: { adminAlerts: { descriptionsToReview: number } } }>(
      ALERTS,
      {},
      adminCookie,
    );
    expect(alerts.data?.me.adminAlerts.descriptionsToReview).toBe(1);
    const [item] = (await adminList())?.items ?? [];
    expect(item?.checkDecision).toBe("REVIEW");

    const REJECT = `mutation ($id: ID!, $category: ContentCategory!) { rejectDescription(id: $id, category: $category) }`;
    expect((await call(REJECT, { id: item?.id, category: "SEXUAL" }, kubaCookie)).code).toBe(
      "FORBIDDEN",
    );
    expect(
      (await call(REJECT, { id: item?.id, category: "SEXUAL" }, adminCookie)).code,
    ).toBeUndefined();
    expect(await reviewOf()).toEqual({
      status: "REJECTED",
      text: "Dwuznaczny tekst.",
      rejectedCategory: "SEXUAL",
      canRequestReview: false,
    });
  });

  it("lets the admin overturn a description the model allowed", async () => {
    await saveBio("Przepuszczony tekst.");
    await runCheck({ decision: "ALLOW", categories: [], reason: "Fine." });
    const [item] = (await adminList("APPROVED_BY_MODEL"))?.items ?? [];

    const REJECT = `mutation ($id: ID!) { rejectDescription(id: $id, category: ADVERTISING) }`;
    expect((await call(REJECT, { id: item?.id }, adminCookie)).code).toBeUndefined();
    expect(await shownBio()).toBeNull();
    expect((await reviewOf())?.rejectedCategory).toBe("ADVERTISING");
  });

  it(`never approves on an error and gives up after ${MAX_CHECK_ATTEMPTS} attempts`, async () => {
    await saveBio("Gram w środy.");
    for (let attempt = 1; attempt <= MAX_CHECK_ATTEMPTS; attempt += 1) {
      await t.db.profileDescription.updateMany({ data: { checkDueAt: new Date() } });
      await runCheck(new Error("overloaded"));
      expect((await reviewOf())?.status).toBe(
        attempt < MAX_CHECK_ATTEMPTS ? "PENDING" : "IN_REVIEW",
      );
    }
    expect(await shownBio()).toBeNull();
    expect((await adminList())?.items[0]?.checkDecision).toBeNull();
  });

  it("waits a minute before asking again", async () => {
    await saveBio("Gram w środy.");
    await runCheck(new Error("overloaded"));

    expect(await runCheck({ decision: "ALLOW", categories: [], reason: "Fine." })).toBe(0);
  });

  it("sends everything to the admin when no model is configured", async () => {
    await saveBio("Gram w środy.");
    await runCheck({ decision: "ALLOW", categories: [], reason: "Fine." }, false);

    expect(checker.checked).toEqual([]);
    expect((await reviewOf())?.status).toBe("IN_REVIEW");
  });

  it("keeps the demo world out of the admin's queue (SR-PRIV-18)", async () => {
    await t.db.player.update({ where: { id: olaId }, data: { isDemo: true } });
    await saveBio("Gram w środy.");
    await runCheck({ decision: "REVIEW", categories: [], reason: "Unclear." });
    expect((await reviewOf())?.status).toBe("PENDING");

    await saveBio("Inny tekst.");
    await runCheck(reject(["VULGAR"]));
    expect((await call(`mutation { requestDescriptionReview { id } }`, {}, olaCookie)).code).toBe(
      "FORBIDDEN",
    );
    expect((await adminList())?.total).toBe(0);
    expect((await adminList("REJECTED_BY_MODEL"))?.total).toBe(0);
  });
});
