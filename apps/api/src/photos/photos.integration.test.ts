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
import { checkPhotos } from "../moderation/photos.js";
import { PHOTO_UPLOAD_PATH } from "./routes.js";
import { retryPhotoFileRemovals } from "./service.js";

let t: TestApp;
let olaCookie: string;
let olaId: string;
let kubaCookie: string;
let adminCookie: string;

// A fresh app per test: the upload limit lives in the app.
beforeEach(async () => {
  t = await startApp();
  olaCookie = await signInCookie(t, "ola@example.com");
  kubaCookie = await signInCookie(t, "kuba@example.com");
  adminCookie = await signInCookie(t, "admin@example.com");
  const club = await t.db.club.create({ data: { name: "Interpadel", city: "Warszawa" } });
  const onboard = (email: string, displayName: string) =>
    t.db.player.update({
      where: { email },
      data: {
        displayName,
        onboardedAt: new Date(),
        level: "C1_B3",
        clubs: { create: [{ clubId: club.id }] },
      },
    });
  olaId = (await onboard("ola@example.com", "Ola")).id;
  await onboard("kuba@example.com", "Kuba");
  await t.db.player.update({ where: { email: "admin@example.com" }, data: { role: "ADMIN" } });
});

afterEach(async () => {
  await resetDatabase(t.db);
  await t.app.close();
});

const jpeg = (width = 800, height = 600) =>
  sharp({ create: { width, height, channels: 3, background: "#c68a86" } })
    .jpeg()
    .withExif({ IFD0: { Copyright: "Ola", ImageDescription: "52.2297, 21.0122" } })
    .toBuffer();

const upload = async (
  body: Buffer,
  { cookie = olaCookie, origin = WEB_URL, type = "image/jpeg" } = {},
) => {
  const boundary = "----pogramy-test";
  const payload = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="photo"\r\nContent-Type: ${type}\r\n\r\n`,
    ),
    body,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  const response = await t.app.inject({
    method: "POST",
    url: PHOTO_UPLOAD_PATH,
    headers: {
      cookie,
      origin,
      "content-type": `multipart/form-data; boundary=${boundary}`,
    },
    payload,
  });
  return {
    status: response.statusCode,
    code: response.body ? response.json<{ code: string }>().code : undefined,
  };
};

const call = async <T>(query: string, variables: Record<string, unknown>, cookie: string) => {
  const response = await graphql<T>(t.app, query, variables, cookie);
  return { data: response.data, code: response.errors?.[0]?.extensions.code };
};

const REVIEW = `query { me { photoReview { status photo { url thumbnailUrl } } } }`;
const PROFILE = `query ($id: ID!) { player(id: $id) { photo { url thumbnailUrl } } }`;
const QUEUE = `query { adminContent { total items { id kind player { displayName } photo { url } } } }`;

interface Review {
  me: { photoReview: { status: string; photo: { url: string } | null } | null };
}
interface Profile {
  player: { photo: { url: string; thumbnailUrl: string } | null };
}
interface Queue {
  adminContent: { total: number; items: { id: string; player: { displayName: string } }[] };
}

// Without a model every photo goes to the admin (D-105); the model's answers: moderation/photos.
const sendToAdmin = () => checkPhotos(t.db, t.storage, null, t.app.log);

const pendingId = async () =>
  (await call<Queue>(QUEUE, {}, adminCookie)).data?.adminContent.items[0]?.id ?? "";

describe("profile photos (PRO-05, D-108)", () => {
  it("stores two WebP sizes without metadata and waits for the check", async () => {
    expect(await upload(await jpeg())).toEqual({ status: 204, code: undefined });

    const files = [...t.storage.files.entries()];
    expect(files).toHaveLength(2);
    for (const [key, file] of files) {
      expect(key).toMatch(/^photos\/[0-9a-f-]+\/(512|128)\.webp$/);
      const metadata = await sharp(Buffer.from(file.body)).metadata();
      expect(metadata.format).toBe("webp");
      expect(metadata.width).toBe(metadata.height);
      expect(metadata.exif).toBeUndefined();
    }

    const review = await call<Review>(REVIEW, {}, olaCookie);
    const pending = review.data?.me.photoReview;
    expect(pending?.status).toBe("PENDING");
    expect(pending?.photo?.url).toMatch(/512\.webp$/);
    expect((await call<Profile>(PROFILE, { id: olaId }, kubaCookie)).data?.player.photo).toBeNull();
  });

  it("refuses what is not a JPEG, PNG or WebP photo, or is too big", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>');

    expect(await upload(Buffer.from("not an image"))).toEqual({
      status: 400,
      code: "VALIDATION_FAILED",
    });
    expect(await upload(svg, { type: "image/svg+xml" })).toEqual({
      status: 400,
      code: "VALIDATION_FAILED",
    });
    expect((await upload(Buffer.alloc(6 * 1024 * 1024))).status).toBe(413);
    expect(t.storage.files.size).toBe(0);
  });

  it("accepts uploads only from the web app, from a signed-in player, 5 a day (SR-API-12)", async () => {
    const photo = await jpeg(200, 200);

    expect((await upload(photo, { origin: "https://elsewhere.example" })).status).toBe(403);
    expect((await upload(photo, { cookie: "" })).status).toBe(401);
    for (let index = 0; index < 5; index += 1) {
      expect((await upload(photo)).status).toBe(204);
    }
    expect(await upload(photo)).toEqual({ status: 429, code: "TOO_MANY_REQUESTS" });
    // A new photo replaces the one still waiting.
    expect(t.storage.files.size).toBe(2);
  });

  it("shows an approved photo to others and keeps it until the next one is approved", async () => {
    await upload(await jpeg());
    await sendToAdmin();
    expect((await call<Queue>(QUEUE, {}, adminCookie)).data?.adminContent).toMatchObject({
      total: 1,
      items: [{ player: { displayName: "Ola" } }],
    });
    expect(
      (
        await call(
          `mutation ($id: ID!) { approvePhoto(id: $id) }`,
          { id: await pendingId() },
          adminCookie,
        )
      ).code,
    ).toBeUndefined();

    const first = (await call<Profile>(PROFILE, { id: olaId }, kubaCookie)).data?.player.photo;
    expect(first?.url).toMatch(/512\.webp$/);
    expect((await call<Review>(REVIEW, {}, olaCookie)).data?.me.photoReview).toBeNull();

    await upload(await jpeg(300, 300));
    await sendToAdmin();
    expect((await call<Profile>(PROFILE, { id: olaId }, kubaCookie)).data?.player.photo).toEqual(
      first,
    );
    await call(
      `mutation ($id: ID!) { approvePhoto(id: $id) }`,
      { id: await pendingId() },
      adminCookie,
    );

    const second = (await call<Profile>(PROFILE, { id: olaId }, kubaCookie)).data?.player.photo;
    expect(second?.url).not.toBe(first?.url);
    expect(t.storage.files.size).toBe(2);
    expect(await t.db.adminAction.count({ where: { action: "PHOTO_APPROVED" } })).toBe(2);
  });

  it("deletes a rejected photo's files and tells only its owner", async () => {
    await upload(await jpeg());
    await sendToAdmin();
    await call(
      `mutation ($id: ID!) { rejectPhoto(id: $id, category: SEXUAL) }`,
      { id: await pendingId() },
      adminCookie,
    );

    expect(t.storage.files.size).toBe(0);
    expect(
      (await t.db.notification.findMany({ where: { recipientId: olaId } })).map(
        (notification) => notification.event,
      ),
    ).toEqual(["PHOTO_REJECTED"]);
    expect((await call<Review>(REVIEW, {}, olaCookie)).data?.me.photoReview).toEqual({
      status: "REJECTED",
      photo: null,
    });
    expect((await call<Queue>(QUEUE, {}, adminCookie)).data?.adminContent.total).toBe(0);
    expect(await t.db.adminAction.count({ where: { action: "PHOTO_REJECTED" } })).toBe(1);
  });

  it("lets only admins review photos", async () => {
    await upload(await jpeg());
    const id = (await t.db.profilePhoto.findFirstOrThrow()).id;

    expect((await call(QUEUE, {}, kubaCookie)).code).toBe("FORBIDDEN");
    expect(
      (await call(`mutation ($id: ID!) { approvePhoto(id: $id) }`, { id }, kubaCookie)).code,
    ).toBe("FORBIDDEN");
  });

  it("leaves demo players' photos out of the admin queue (D-106)", async () => {
    await upload(await jpeg());
    await t.db.player.update({ where: { id: olaId }, data: { isDemo: true } });
    await sendToAdmin();

    expect((await call<Queue>(QUEUE, {}, adminCookie)).data?.adminContent.total).toBe(0);
  });

  it("keeps the demo account's photo as it is (D-113)", async () => {
    await upload(await jpeg());
    await t.db.player.update({ where: { id: olaId }, data: { isDemo: true } });

    expect(await upload(await jpeg())).toEqual({ status: 403, code: "FORBIDDEN" });
    expect((await call(`mutation { removeProfilePhoto { id } }`, {}, olaCookie)).code).toBe(
      "FORBIDDEN",
    );
    expect(await t.db.profilePhoto.count()).toBe(1);
  });

  it("keeps the new photo and deletes the account while the storage is down (D-117)", async () => {
    await upload(await jpeg());
    const remove = vi.spyOn(t.storage, "remove").mockRejectedValue(new Error("R2 is down"));

    expect((await upload(await jpeg(300, 300))).status).toBe(204);
    const { key } = await t.db.profilePhoto.findFirstOrThrow({ where: { playerId: olaId } });
    expect(t.storage.files.has(`${key}/512.webp`)).toBe(true);

    const emails = t.email.sent.length;
    const DELETE = `mutation { deleteAccount(displayName: "Ola") }`;
    expect((await call(DELETE, {}, olaCookie)).code).toBeUndefined();
    expect(t.email.sent).toHaveLength(emails + 1);
    expect(t.storage.files.size).toBe(4);

    remove.mockRestore();
    expect(await retryPhotoFileRemovals(t.db, t.storage)).toEqual({ removed: 2, failed: 0 });
    expect(t.storage.files.size).toBe(0);
  });

  it("removes every photo and its files on request and with the account", async () => {
    await upload(await jpeg());
    await sendToAdmin();
    await call(
      `mutation ($id: ID!) { approvePhoto(id: $id) }`,
      { id: await pendingId() },
      adminCookie,
    );
    await upload(await jpeg(300, 300));

    await call(`mutation { removeProfilePhoto { id } }`, {}, olaCookie);
    expect(t.storage.files.size).toBe(0);
    expect(await t.db.profilePhoto.count()).toBe(0);

    await upload(await jpeg());
    await t.db.player.update({ where: { id: olaId }, data: { bio: "Gram w soboty." } });
    await call(`mutation { deleteAccount(displayName: "Ola") }`, {}, olaCookie);
    expect(t.storage.files.size).toBe(0);
    expect(await t.db.profilePhoto.count()).toBe(0);
    expect((await t.db.player.findUniqueOrThrow({ where: { id: olaId } })).bio).toBeNull();
  });
});
