import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { post, resetDatabase, startApp, type TestApp } from "../../test/harness.js";
import { deleteOldRateLimits } from "./retention.js";

let t: TestApp;

beforeAll(async () => {
  t = await startApp({
    NODE_ENV: "production",
    API_URL: "https://api.example.test",
    WEB_URL: "https://example.test",
    TRUST_PROXY_HOPS: "2",
    RESEND_API_KEY: "re_unused_in_this_test",
    EMAIL_FROM: "Pogramy <no-reply@mail.pogramy.app>",
    R2_ACCOUNT_ID: "unused-in-this-test",
    R2_ACCESS_KEY_ID: "unused-in-this-test",
    R2_SECRET_ACCESS_KEY: "unused-in-this-test",
    R2_BUCKET: "unused-in-this-test",
  });
  await resetDatabase(t.db);
});
afterAll(async () => {
  await resetDatabase(t.db);
  await t.app.close();
});

const attempt = (forwardedFor: string) =>
  post(
    t.app,
    "/api/auth/sign-in/email",
    { email: "nobody@example.com", password: "wrong password" },
    { origin: "https://example.test", "x-forwarded-for": forwardedFor },
  );

// Chains as seen on Railway: "client, CDN edge", with the internal proxy as the socket peer.
describe("rate limiting (SR-AUTH-06)", () => {
  it("limits sign-in attempts per client IP and stores the counters in the database", async () => {
    const statuses = [];
    for (let i = 0; i < 4; i++) {
      statuses.push((await attempt("203.0.113.7, 152.233.43.33")).statusCode);
    }

    expect(statuses.slice(0, 3)).not.toContain(429);
    expect(statuses[3]).toBe(429);
    expect(await t.db.rateLimit.count()).toBeGreaterThan(0);
  });

  it("keys on the client, not on the CDN node", async () => {
    expect((await attempt("203.0.113.7, 152.233.43.34")).statusCode).toBe(429);
    expect((await attempt("203.0.113.7")).statusCode).toBe(429);
  });

  it("counts other clients behind the same CDN node separately", async () => {
    const response = await attempt("203.0.113.8, 152.233.43.33");
    expect(response.statusCode).not.toBe(429);
  });

  it("ignores extra addresses in front of the client", async () => {
    const response = await attempt("198.51.100.99, 203.0.113.7, 152.233.43.33");
    expect(response.statusCode).toBe(429);
  });
});

describe("rate limit retention (SR-DATA-14)", () => {
  it("deletes counters a day after their last request", async () => {
    await attempt("203.0.113.9, 152.233.43.33");
    const count = await t.db.rateLimit.count();

    expect(await deleteOldRateLimits(t.db)).toBe(0);
    const dayLater = new Date(Date.now() + 24 * 60 * 60 * 1000 + 1000);
    expect(await deleteOldRateLimits(t.db, dayLater)).toBe(count);
    expect(await t.db.rateLimit.count()).toBe(0);
  });
});
