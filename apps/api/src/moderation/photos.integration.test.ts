import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  graphql,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
  WEB_URL,
} from "../../test/harness.js";
import { deliverNotifications } from "../notifications/delivery.js";
import { PHOTO_UPLOAD_PATH } from "../photos/routes.js";
import { retryPhotoFileRemovals } from "../photos/service.js";
import { type CheckResult, MemoryContentChecker } from "./checker.js";
import { MAX_CHECK_ATTEMPTS } from "./descriptions.js";
import { checkPhotos, deleteOldRejectedPhotoFiles, requestPhotoReview } from "./photos.js";

let t: TestApp;
let checker: MemoryContentChecker;
let olaCookie: string;
let olaId: string;
let kubaCookie: string;
let adminCookie: string;

// A fresh app per test: the upload limit lives in the app.
beforeEach(async () => {
  t = await startApp();
  checker = new MemoryContentChecker();
  olaCookie = await signInCookie(t, "ola@example.com");
  kubaCookie = await signInCookie(t, "kuba@example.com");
  adminCookie = await signInCookie(t, "admin@example.com");
  const club = await t.db.club.create({ data: { name: "Interpadel", city: "Warszawa" } });
  const onboard = (email: string, displayName: string) =>
    t.db.player.update({
      where: { email },
      data: { displayName, onboardedAt: new Date(), clubs: { create: [{ clubId: club.id }] } },
    });
  olaId = (await onboard("ola@example.com", "Ola")).id;
  await onboard("kuba@example.com", "Kuba");
  await t.db.player.update({ where: { email: "admin@example.com" }, data: { role: "ADMIN" } });
});

afterEach(async () => {
  await resetDatabase(t.db);
  await t.app.close();
});

const upload = async (size = 600) => {
  const body = await sharp({
    create: { width: size, height: size, channels: 3, background: "#c68a86" },
  })
    .jpeg()
    .toBuffer();
  const boundary = "----pogramy-test";
  const response = await t.app.inject({
    method: "POST",
    url: PHOTO_UPLOAD_PATH,
    headers: {
      cookie: olaCookie,
      origin: WEB_URL,
      "content-type": `multipart/form-data; boundary=${boundary}`,
    },
    payload: Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="photo"\r\nContent-Type: image/jpeg\r\n\r\n`,
      ),
      body,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]),
  });
  expect(response.statusCode).toBe(204);
};

const call = async <T>(query: string, variables: Record<string, unknown>, cookie: string) => {
  const response = await graphql<T>(t.app, query, variables, cookie);
  return { data: response.data, code: response.errors?.[0]?.extensions.code };
};

const runCheck = (result: CheckResult | Error, withChecker = true) => {
  checker.next = result;
  return checkPhotos(t.db, t.storage, withChecker ? checker : null, t.app.log);
};

interface Review {
  status: string;
  photo: { url: string } | null;
  rejectedCategory: string | null;
  rejectionMessage: string | null;
  canRequestReview: boolean;
}
const reviewOf = async () =>
  (
    await call<{ me: { photoReview: Review | null } }>(
      `query { me { photoReview { status photo { url } rejectedCategory rejectionMessage canRequestReview } } }`,
      {},
      olaCookie,
    )
  ).data?.me.photoReview;

const shownPhoto = async () =>
  (
    await call<{ player: { photo: { url: string } | null } }>(
      `query ($id: ID!) { player(id: $id) { photo { url } } }`,
      { id: olaId },
      kubaCookie,
    )
  ).data?.player.photo;

interface AdminPhoto {
  id: string;
  kind: string;
  checkDecision: string | null;
  checkReason: string | null;
  reviewRequestedAt: string | null;
  photo: { url: string } | null;
}
const adminList = async (filter = "TO_REVIEW") =>
  (
    await call<{ adminContent: { total: number; items: AdminPhoto[] } }>(
      `query ($filter: ContentFilter) {
        adminContent(filter: $filter) { total items { id kind checkDecision checkReason reviewRequestedAt photo { url } } }
      }`,
      { filter },
      adminCookie,
    )
  ).data?.adminContent;

const notifications = async () =>
  (await t.db.notification.findMany({ where: { recipientId: olaId } })).map(
    (notification) => notification.event,
  );

const deliver = () => deliverNotifications(t.db, t.email, WEB_URL, t.app.log);

const APPROVE = `mutation ($id: ID!) { approvePhoto(id: $id) }`;
const REJECT = `mutation ($id: ID!, $category: ContentCategory!, $message: String) {
  rejectPhoto(id: $id, category: $category, message: $message)
}`;

describe("profile photo check (D-105)", () => {
  it("shows a photo to others once the model allows it, in place of the approved one", async () => {
    await upload();
    expect(await shownPhoto()).toBeNull();

    expect(await runCheck({ decision: "ALLOW", categories: [], reason: "Fine." })).toBe(1);
    const first = await shownPhoto();
    expect(first?.url).toMatch(/512\.webp$/);
    expect(await reviewOf()).toBeNull();
    const [sent] = checker.checkedPhotos;
    expect(sent && (await sharp(sent).metadata())).toMatchObject({ format: "webp", width: 512 });

    await upload(300);
    await runCheck({ decision: "ALLOW", categories: [], reason: "Fine." });
    expect((await shownPhoto())?.url).not.toBe(first?.url);
    expect(t.storage.files.size).toBe(2);
    expect(await t.db.profilePhoto.count()).toBe(1);
    expect(await notifications()).toEqual([]);
  });

  it("keeps a photo the model rejected for one review request and tells the owner", async () => {
    await upload();
    await runCheck({ decision: "REJECT", categories: ["CONTACT"], reason: "Phone number." });

    expect(await shownPhoto()).toBeNull();
    expect(await reviewOf()).toMatchObject({
      status: "REJECTED",
      rejectedCategory: "CONTACT",
      canRequestReview: true,
    });
    expect((await reviewOf())?.photo).not.toBeNull();
    expect(await notifications()).toEqual(["PHOTO_REJECTED"]);
    await deliver();
    expect(t.email.sent.at(-1)).toMatchObject({
      subject: "Twoje zdjęcie nie zostało zaakceptowane",
    });
    expect(t.email.sent.at(-1)?.text).toContain("Zawiera dane kontaktowe.");

    const REQUEST = `mutation { requestPhotoReview { id } }`;
    expect((await call(REQUEST, {}, olaCookie)).code).toBeUndefined();
    expect((await call(REQUEST, {}, olaCookie)).code).toBe("INVALID_STATE");
    const [queued] = (await adminList())?.items ?? [];
    expect(queued).toMatchObject({ kind: "PHOTO", checkDecision: "REJECT" });
    expect(queued?.reviewRequestedAt).not.toBeNull();

    expect((await call(APPROVE, { id: queued?.id }, adminCookie)).code).toBeUndefined();
    expect(await shownPhoto()).not.toBeNull();
    expect(await notifications()).toEqual(["PHOTO_REJECTED", "PHOTO_APPROVED"]);
    await deliver();
    expect(t.email.sent.at(-1)?.subject).toBe("Twoje zdjęcie zostało zatwierdzone");
  });

  it("sends unclear photos to the admin and says nothing on a plain approval", async () => {
    await upload();
    await runCheck({ decision: "REVIEW", categories: ["SEXUAL"], reason: "Unclear pose." });

    expect((await reviewOf())?.status).toBe("IN_REVIEW");
    const [queued] = (await adminList())?.items ?? [];
    expect(queued).toMatchObject({ checkDecision: "REVIEW", checkReason: "Unclear pose." });
    await call(APPROVE, { id: queued?.id }, adminCookie);
    expect(await shownPhoto()).not.toBeNull();
    expect(await notifications()).toEqual([]);
  });

  it("asks the admin for their own words with „Inne” and deletes the files", async () => {
    await upload();
    await runCheck({ decision: "REVIEW", categories: [], reason: "Unclear." });
    const id = (await adminList())?.items[0]?.id;

    expect((await call(REJECT, { id, category: "OTHER" }, adminCookie)).code).toBe(
      "VALIDATION_FAILED",
    );
    const message = "Zdjęcie przedstawia kogoś innego.";
    expect((await call(REJECT, { id, category: "OTHER", message }, adminCookie)).code).toBe(
      undefined,
    );
    expect(t.storage.files.size).toBe(0);
    expect(await reviewOf()).toEqual({
      status: "REJECTED",
      photo: null,
      rejectedCategory: "OTHER",
      rejectionMessage: message,
      canRequestReview: false,
    });
    await deliver();
    expect(t.email.sent.at(-1)?.text).toContain(message);
  });

  it("lets the admin overturn the model either way", async () => {
    await upload();
    await runCheck({ decision: "ALLOW", categories: [], reason: "Fine." });
    const approved = (await adminList("APPROVED_BY_MODEL"))?.items[0]?.id;
    expect((await call(REJECT, { id: approved, category: "SEXUAL" }, adminCookie)).code).toBe(
      undefined,
    );
    expect(await shownPhoto()).toBeNull();
    expect(t.storage.files.size).toBe(0);

    await upload(300);
    await runCheck({ decision: "REJECT", categories: ["VULGAR"], reason: "Gesture." });
    const rejected = (await adminList("REJECTED_BY_MODEL"))?.items[0];
    expect(rejected?.photo).not.toBeNull();
    expect((await call(APPROVE, { id: rejected?.id }, adminCookie)).code).toBeUndefined();
    expect(await shownPhoto()).not.toBeNull();
  });

  it(`never approves on an error and gives up after ${MAX_CHECK_ATTEMPTS} attempts`, async () => {
    await upload();
    for (let attempt = 1; attempt <= MAX_CHECK_ATTEMPTS; attempt += 1) {
      await t.db.profilePhoto.updateMany({ data: { checkDueAt: new Date() } });
      await runCheck(new Error("Overloaded"));
      expect((await reviewOf())?.status).toBe(
        attempt < MAX_CHECK_ATTEMPTS ? "PENDING" : "IN_REVIEW",
      );
    }
    expect(await shownPhoto()).toBeNull();
    expect((await adminList())?.items[0]?.checkDecision).toBeNull();
  });

  it("deletes the files of a photo the model rejected after 30 days", async () => {
    await upload();
    await runCheck({ decision: "REJECT", categories: ["CONTACT"], reason: "Phone number." });
    await t.db.profilePhoto.updateMany({
      data: { decidedAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000) },
    });

    expect(await deleteOldRejectedPhotoFiles(t.db, t.storage)).toBe(1);
    expect(t.storage.files.size).toBe(0);
    expect(await reviewOf()).toMatchObject({
      status: "REJECTED",
      photo: null,
      canRequestReview: false,
    });
  });

  it("rejects a photo while the storage is down and deletes its files later (D-117)", async () => {
    await upload();
    await runCheck({ decision: "REVIEW", categories: [], reason: "Unclear." });
    const [item] = (await adminList())?.items ?? [];
    const remove = vi.spyOn(t.storage, "remove").mockRejectedValue(new Error("R2 is down"));

    const { code } = await call(REJECT, { id: item?.id, category: "CONTACT" }, adminCookie);
    expect(code).toBeUndefined();
    expect(await reviewOf()).toMatchObject({ status: "REJECTED", photo: null });
    expect(await retryPhotoFileRemovals(t.db, t.storage)).toEqual({ removed: 0, failed: 1 });
    expect(t.storage.files.size).toBe(2);

    remove.mockRestore();
    expect(await retryPhotoFileRemovals(t.db, t.storage)).toEqual({ removed: 1, failed: 0 });
    expect(t.storage.files.size).toBe(0);
    expect(await t.db.photoFileRemoval.count()).toBe(0);
  });

  it("accepts one of two review requests sent at once", async () => {
    await upload();
    await runCheck({ decision: "REJECT", categories: ["CONTACT"], reason: "Phone number." });

    const results = await Promise.allSettled([
      requestPhotoReview(t.db, olaId),
      requestPhotoReview(t.db, olaId),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.find((result) => result.status === "rejected")?.reason).toMatchObject({
      extensions: { code: "INVALID_STATE" },
    });
  });

  it("keeps the demo world out of the admin's queue (SR-PRIV-18)", async () => {
    await upload();
    await t.db.player.update({ where: { id: olaId }, data: { isDemo: true } });
    await runCheck({ decision: "REVIEW", categories: [], reason: "Unclear." });

    expect((await reviewOf())?.status).toBe("PENDING");
    expect((await adminList())?.total).toBe(0);
  });
});
