import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import {
  isSignedIn,
  PASSWORD,
  post,
  resetDatabase,
  sessionCookie,
  signUpVerified,
  startApp,
  type TestApp,
  tokenFromLastEmail,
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

const signIn = (email: string, password = PASSWORD) =>
  post(t.app, "/api/auth/sign-in/email", { email, password });

const verifyMagicLink = (token: string) =>
  t.app.inject({ method: "GET", url: `/api/auth/magic-link/verify?token=${token}` });

describe("sign-up", () => {
  it("stores the email lowercased and records the terms acceptance (SR-DATA-03)", async () => {
    await post(t.app, "/api/auth/sign-up/email", {
      email: "Gracz@Example.com",
      password: PASSWORD,
      name: "Gracz",
    });
    const player = await t.db.player.findUniqueOrThrow({ where: { email: "gracz@example.com" } });
    expect(player.termsAcceptedAt).toBeInstanceOf(Date);
    expect(player.emailVerified).toBe(false);
  });

  it.each([
    ["9 characters", "a".repeat(9), 400],
    ["10 characters", "a".repeat(10), 200],
    ["129 characters", "a".repeat(129), 400],
  ])("password of %s (SR-AUTH-13)", async (_case, password, status) => {
    const response = await post(t.app, "/api/auth/sign-up/email", {
      email: "gracz@example.com",
      password,
      name: "Gracz",
    });
    expect(response.statusCode).toBe(status);
  });
});

describe("email verification (SR-AUTH-03)", () => {
  it("blocks password sign-in until the email is verified", async () => {
    await post(t.app, "/api/auth/sign-up/email", {
      email: "gracz@example.com",
      password: PASSWORD,
      name: "Gracz",
    });
    const response = await signIn("gracz@example.com");
    expect(response.statusCode).toBe(403);
    expect(response.json()).toMatchObject({ code: "EMAIL_NOT_VERIFIED" });
  });

  it("stops a pre-registered attacker password once the owner signs in with a magic link", async () => {
    await post(t.app, "/api/auth/sign-up/email", {
      email: "victim@example.com",
      password: "attacker-chosen-password",
      name: "Attacker",
    });
    await post(t.app, "/api/auth/sign-in/magic-link", { email: "victim@example.com" });
    const verified = await verifyMagicLink(tokenFromLastEmail(t.email, "/auth/magic-link"));
    expect(verified.statusCode).toBe(200);

    const attacker = await signIn("victim@example.com", "attacker-chosen-password");
    expect(attacker.statusCode).not.toBe(200);
  });
});

describe("magic link", () => {
  it("does not create accounts (SR-AUTH-02)", async () => {
    await post(t.app, "/api/auth/sign-in/magic-link", { email: "nobody@example.com" });
    expect(await t.db.player.count()).toBe(0);
  });

  it("answers the same for unknown emails but sends nothing to them (SR-AUTH-15)", async () => {
    await signUpVerified(t, "gracz@example.com");
    t.email.sent.length = 0;

    const unknown = await post(t.app, "/api/auth/sign-in/magic-link", {
      email: "nobody@example.com",
    });
    const known = await post(t.app, "/api/auth/sign-in/magic-link", { email: "gracz@example.com" });

    expect(unknown.statusCode).toBe(known.statusCode);
    expect(unknown.body).toBe(known.body);
    expect(t.email.sent.map((e) => e.to)).toEqual(["gracz@example.com"]);
  });

  it("links to the web app over https paths, not a custom scheme (SR-AUTH-09)", async () => {
    await signUpVerified(t, "gracz@example.com");
    await post(t.app, "/api/auth/sign-in/magic-link", { email: "gracz@example.com" });
    expect(t.email.sent.at(-1)?.text).toContain("http://localhost:5173/auth/magic-link?token=");
  });

  it("stores only a hash of the token and accepts it once (SR-AUTH-10)", async () => {
    await signUpVerified(t, "gracz@example.com");
    await post(t.app, "/api/auth/sign-in/magic-link", { email: "gracz@example.com" });
    const token = tokenFromLastEmail(t.email, "/auth/magic-link");

    const rows = await t.db.verification.findMany();
    expect(rows.some((row) => row.identifier.includes(token) || row.value.includes(token))).toBe(
      false,
    );

    expect((await verifyMagicLink(token)).statusCode).toBe(200);
    expect((await verifyMagicLink(token)).statusCode).not.toBe(200);
  });

  it("rejects an expired token (SR-AUTH-10)", async () => {
    await signUpVerified(t, "gracz@example.com");
    await post(t.app, "/api/auth/sign-in/magic-link", { email: "gracz@example.com" });
    await t.db.verification.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });

    const response = await verifyMagicLink(tokenFromLastEmail(t.email, "/auth/magic-link"));
    expect(response.statusCode).not.toBe(200);
  });
});

describe("redirects (SR-AUTH-05)", () => {
  it.each([
    "https://evil.example",
    "//evil.example",
    "evil.example/path",
    "http://localhost:5173.evil.example",
  ])("rejects callbackURL %s", async (callbackURL) => {
    await signUpVerified(t, "gracz@example.com");
    const response = await post(t.app, "/api/auth/sign-in/magic-link", {
      email: "gracz@example.com",
      callbackURL,
    });
    expect(response.statusCode).toBe(403);
  });

  it("accepts the web app as callbackURL", async () => {
    await signUpVerified(t, "gracz@example.com");
    const response = await post(t.app, "/api/auth/sign-in/magic-link", {
      email: "gracz@example.com",
      callbackURL: "http://localhost:5173/today",
    });
    expect(response.statusCode).toBe(200);
  });
});

describe("sessions", () => {
  it("accepts only the signed cookie (SR-AUTH-17)", async () => {
    await signUpVerified(t, "gracz@example.com");
    const cookie = sessionCookie(await signIn("gracz@example.com"));
    const [name, value = ""] = cookie.split("=");
    const [token = ""] = decodeURIComponent(value).split(".");

    expect(await isSignedIn(t.app, cookie)).toBe(true);
    expect(await isSignedIn(t.app, `${name}=${token}`)).toBe(false);
    expect(await isSignedIn(t.app, `${name}=${encodeURIComponent(`${token}.forged`)}`)).toBe(false);
  });

  it("stores no IP address or user agent (SR-DATA-13)", async () => {
    await signUpVerified(t, "gracz@example.com");
    await post(
      t.app,
      "/api/auth/sign-in/email",
      { email: "gracz@example.com", password: PASSWORD },
      { "user-agent": "Test browser", "x-forwarded-for": "203.0.113.7" },
    );

    const sessions = await t.db.session.findMany({ select: { ipAddress: true, userAgent: true } });
    expect(sessions.length).toBeGreaterThan(0);
    expect(sessions).toEqual(sessions.map(() => ({ ipAddress: null, userAgent: null })));
  });

  it("blocks sign-in of a suspended player and ignores their surviving session (SR-AUTH-11)", async () => {
    await signUpVerified(t, "gracz@example.com");
    const cookie = sessionCookie(await signIn("gracz@example.com"));
    await t.db.player.updateMany({ data: { suspendedAt: new Date() } });

    const response = await signIn("gracz@example.com");
    expect(response.statusCode).toBe(403);
    expect(response.json<{ code: string }>().code).toBe("ACCOUNT_SUSPENDED");
    expect(await isSignedIn(t.app, cookie)).toBe(false);
  });

  it("revokes other sessions on password reset (SR-AUTH-12)", async () => {
    await signUpVerified(t, "gracz@example.com");
    const cookie = sessionCookie(await signIn("gracz@example.com"));

    await post(t.app, "/api/auth/request-password-reset", { email: "gracz@example.com" });
    const token = tokenFromLastEmail(t.email, "/auth/reset-password");
    const reset = await post(t.app, "/api/auth/reset-password", {
      token,
      newPassword: "a brand new password",
    });

    expect(reset.statusCode).toBe(200);
    expect(await isSignedIn(t.app, cookie)).toBe(false);
  });

  it("answers a password reset request the same for unknown emails (SR-AUTH-15)", async () => {
    await signUpVerified(t, "gracz@example.com");
    const unknown = await post(t.app, "/api/auth/request-password-reset", {
      email: "nobody@example.com",
    });
    const known = await post(t.app, "/api/auth/request-password-reset", {
      email: "gracz@example.com",
    });
    expect(unknown.statusCode).toBe(known.statusCode);
    expect(unknown.body).toBe(known.body);
  });
});
