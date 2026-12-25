import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  graphql,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
} from "../../test/harness.js";
import type { ContentStatus } from "../generated/prisma/client.js";
import { deliverNotifications } from "../notifications/delivery.js";
import { type CheckResult, MemoryContentChecker } from "./checker.js";
import { listContent } from "./content.js";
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
const ADMIN_LIST = `query ($filter: ContentFilter) {
  adminContent(filter: $filter) { total items { id text checkDecision checkReason reviewRequestedAt } }
}`;
const adminList = async (filter = "TO_REVIEW") =>
  (
    await call<{ adminContent: { total: number; items: AdminDescription[] } }>(
      ADMIN_LIST,
      { filter },
      adminCookie,
    )
  ).data?.adminContent;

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

  it("tells the owner about every rejection and an approval they asked for, in the app and by email", async () => {
    const eventsOf = async () =>
      (
        await t.db.notification.findMany({
          where: { recipientId: olaId },
          orderBy: { createdAt: "asc" },
        })
      ).map((notification) => notification.event);
    const deliver = () => deliverNotifications(t.db, t.email, "http://localhost:5173", t.app.log);

    await saveBio("Pisz na insta: ola kropka padel.");
    await runCheck(reject(["CONTACT"]));
    expect(await eventsOf()).toEqual(["DESCRIPTION_REJECTED"]);
    expect(await deliver()).toBe(1);
    expect(t.email.sent.at(-1)).toMatchObject({
      to: "ola@example.com",
      subject: "Twój opis nie został zaakceptowany",
    });
    expect(t.email.sent.at(-1)?.text).toContain("Zawiera dane kontaktowe.");

    await call(`mutation { requestDescriptionReview { id } }`, {}, olaCookie);
    const [item] = (await adminList())?.items ?? [];
    const APPROVE = `mutation ($id: ID!) { approveDescription(id: $id) }`;
    await call(APPROVE, { id: item?.id }, adminCookie);
    expect(await eventsOf()).toEqual(["DESCRIPTION_REJECTED", "DESCRIPTION_APPROVED"]);
    expect(await deliver()).toBe(1);
    expect(t.email.sent.at(-1)?.subject).toBe("Twój opis został zatwierdzony");
  });

  it("asks the admin for their own words with „Inne” and shows them to the owner", async () => {
    await saveBio("Mam lewe bilety na mecze.");
    await runCheck({ decision: "REVIEW", categories: [], reason: "Unclear." });
    const [item] = (await adminList())?.items ?? [];
    const REJECT = `mutation ($id: ID!, $category: ContentCategory!, $message: String) {
      rejectDescription(id: $id, category: $category, message: $message)
    }`;

    expect((await call(REJECT, { id: item?.id, category: "OTHER" }, adminCookie)).code).toBe(
      "VALIDATION_FAILED",
    );
    const message = "Profil służy do szukania partnerów, nie do sprzedaży.";
    expect(
      (await call(REJECT, { id: item?.id, category: "OTHER", message }, adminCookie)).code,
    ).toBeUndefined();
    const REVIEW_MESSAGE = `query { me { descriptionReview { rejectedCategory rejectionMessage } } }`;
    expect(
      (await call<{ me: { descriptionReview: unknown } }>(REVIEW_MESSAGE, {}, olaCookie)).data?.me
        .descriptionReview,
    ).toEqual({ rejectedCategory: "OTHER", rejectionMessage: message });
    await deliverNotifications(t.db, t.email, "http://localhost:5173", t.app.log);
    expect(t.email.sent.at(-1)?.text).toContain(message);
  });

  it("keeps the admin's words only with „Inne”", async () => {
    await saveBio("Inny tekst.");
    await runCheck({ decision: "REVIEW", categories: [], reason: "Unclear." });
    const [item] = (await adminList())?.items ?? [];
    await call(
      `mutation ($id: ID!) { rejectDescription(id: $id, category: VULGAR, message: "Słowo.") }`,
      { id: item?.id },
      adminCookie,
    );
    expect(
      (await t.db.profileDescription.findFirstOrThrow({ where: { playerId: olaId } }))
        .rejectionMessage,
    ).toBeNull();
  });

  it("says nothing when an unclear description is simply approved", async () => {
    await saveBio("Dwuznaczny tekst.");
    await runCheck({ decision: "REVIEW", categories: [], reason: "Unclear." });
    const [item] = (await adminList())?.items ?? [];
    await call(
      `mutation ($id: ID!) { approveDescription(id: $id) }`,
      { id: item?.id },
      adminCookie,
    );

    expect(await t.db.notification.count({ where: { recipientId: olaId } })).toBe(0);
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

  it("lists photos and descriptions together in the queue, oldest first, page by page", async () => {
    const kubaId = (await t.db.player.findUniqueOrThrow({ where: { email: "kuba@example.com" } }))
      .id;
    await t.db.profilePhoto.create({
      data: {
        playerId: kubaId,
        key: "photos/kuba",
        status: "IN_REVIEW",
        createdAt: new Date(Date.now() - 60_000),
      },
    });
    await saveBio("Dwuznaczny tekst.");
    await runCheck({ decision: "REVIEW", categories: [], reason: "Unclear." });

    const PAGE = `query ($page: Int, $pageSize: Int) { adminContent(page: $page, pageSize: $pageSize) { total items { kind text photo { url } } } }`;
    const page = async (number: number) =>
      (
        await call<{
          adminContent: {
            total: number;
            items: { kind: string; text: string | null; photo: unknown }[];
          };
        }>(PAGE, { page: number, pageSize: 25 }, adminCookie)
      ).data?.adminContent;
    expect(await page(1)).toEqual({
      total: 2,
      items: [
        { kind: "PHOTO", text: null, photo: { url: "memory://photos/kuba/512.webp" } },
        { kind: "DESCRIPTION", text: "Dwuznaczny tekst.", photo: null },
      ],
    });
    expect((await page(2))?.items).toEqual([]);
    expect((await adminList("REJECTED_BY_MODEL"))?.total).toBe(0);
  });

  it("pages both tables as one list with the same conditions as the counters", async () => {
    const admin = await t.db.player.findUniqueOrThrow({ where: { email: "admin@example.com" } });
    const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    let players = 0;
    // A new player for every row: the database allows one waiting version per player.
    const add = async (
      kind: "DESCRIPTION" | "PHOTO",
      status: ContentStatus,
      days: number,
      { isDemo = false, reviewedById = null as string | null } = {},
    ) => {
      players += 1;
      const player = await t.db.player.create({
        data: {
          email: `player${players}@example.com`,
          displayName: "Gracz",
          isDemo,
          termsAcceptedAt: new Date(),
        },
      });
      const data = {
        playerId: player.id,
        status,
        reviewedById,
        createdAt: daysAgo(days),
        decidedAt: status === "IN_REVIEW" ? null : daysAgo(days),
      };
      await (kind === "PHOTO"
        ? t.db.profilePhoto.create({ data: { ...data, key: `photos/${players}` } })
        : t.db.profileDescription.create({ data: { ...data, text: "Opis" } }));
    };
    for (const status of ["IN_REVIEW", "REJECTED", "APPROVED"] as const) {
      await add("DESCRIPTION", status, 1);
      await add("PHOTO", status, 2);
      await add("DESCRIPTION", status, 3);
      await add("PHOTO", status, 4);
      await add("DESCRIPTION", status, 5);
      await add("DESCRIPTION", status, 2, { isDemo: true });
      await add("PHOTO", status, 1, { isDemo: true });
      if (status !== "IN_REVIEW") {
        await add("PHOTO", status, 1, { reviewedById: admin.id });
        await add("PHOTO", status, 31);
      }
    }

    for (const filter of ["TO_REVIEW", "REJECTED_BY_MODEL", "APPROVED_BY_MODEL"] as const) {
      const pages = await Promise.all(
        [1, 2, 3, 4].map((page) => listContent(t.db, filter, { page, pageSize: 2 })),
      );
      const kinds = ["DESCRIPTION", "PHOTO", "DESCRIPTION", "PHOTO", "DESCRIPTION"];
      expect(pages.map((page) => page.total)).toEqual([5, 5, 5, 5]);
      expect(pages.map((page) => page.items.length)).toEqual([2, 2, 1, 0]);
      const items = pages.flatMap((page) => page.items);
      expect(items.map((item) => item.kind)).toEqual(kinds);
      const times = items.map((item) => item.createdAt.getTime());
      const oldestFirst = times.toSorted((a, b) => a - b);
      expect(times).toEqual(filter === "TO_REVIEW" ? oldestFirst : oldestFirst.toReversed());
    }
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
