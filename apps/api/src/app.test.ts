import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";

import { buildApp } from "./app.js";
import type { Db } from "./db.js";
import { parseEnv } from "./env.js";

const env = parseEnv({
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  DATABASE_URL: "postgresql://user:pass@localhost:5432/test",
  API_URL: "http://localhost:4000",
  WEB_URL: "http://localhost:5173",
  BETTER_AUTH_SECRET: "test-secret-with-at-least-32-characters",
});

const fakeDb = (queryRaw: () => Promise<unknown>): Db =>
  ({ $queryRaw: vi.fn(queryRaw), $disconnect: vi.fn() }) as unknown as Db;

let app: FastifyInstance | undefined;
afterEach(async () => {
  await app?.close();
});

describe("GET /health", () => {
  it("returns ok when the database answers", async () => {
    app = await buildApp(
      env,
      fakeDb(() => Promise.resolve([{ "?column?": 1 }])),
    );
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  });

  it("returns 503 when the database is unreachable", async () => {
    app = await buildApp(
      env,
      fakeDb(() => Promise.reject(new Error("connection refused"))),
    );
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(503);
  });
});

describe("POST /graphql", () => {
  it("serves the contract from @pogramy/graphql-schema", async () => {
    app = await buildApp(
      env,
      fakeDb(() => Promise.resolve([])),
    );
    const response = await app.inject({
      method: "POST",
      url: "/graphql",
      payload: { query: '{ __type(name: "InvitationStatus") { enumValues { name } } }' },
    });
    expect(response.statusCode).toBe(200);
    const body = response.json<{ data: { __type: { enumValues: { name: string }[] } } }>();
    expect(body.data.__type.enumValues.map((value) => value.name)).toContain("PENDING");
  });

  it.each([
    ["a query", "{ me { id } }"],
    ["a mutation", "mutation { resumeAvailability { pausedUntil } }"],
    ["a private field hidden in a fragment", "query { ...F } fragment F on Query { me { id } }"],
    ["a public field next to a private one", "{ clubs { id } me { id } }"],
  ])("rejects %s without a session (SR-AUTHZ-01)", async (_case, query) => {
    app = await buildApp(
      env,
      fakeDb(() => Promise.resolve([])),
    );
    const response = await app.inject({ method: "POST", url: "/graphql", payload: { query } });
    expect(response.statusCode).toBe(401);
    const body = response.json<{ errors: { extensions: { code: string } }[] }>();
    expect(body.errors[0]?.extensions.code).toBe("UNAUTHENTICATED");
  });

  it("lets public operations through without a session", async () => {
    app = await buildApp(
      env,
      fakeDb(() => Promise.resolve([])),
    );
    const response = await app.inject({
      method: "POST",
      url: "/graphql",
      payload: { query: "{ clubs { id } }" },
    });
    const body = response.json<{ errors?: { extensions: { code: string } }[] }>();
    // The fake database has no clubs table, so it fails later, but not for lack of a session.
    expect(body.errors?.[0]?.extensions.code).not.toBe("UNAUTHENTICATED");
  });
});

describe("/api/auth", () => {
  it("is served by Better Auth", async () => {
    app = await buildApp(
      env,
      fakeDb(() => Promise.resolve([])),
    );
    const response = await app.inject({ method: "GET", url: "/api/auth/ok" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ok: true });
  });
});

describe("CORS (SR-API-05)", () => {
  const preflight = async (origin: string) => {
    app = await buildApp(
      env,
      fakeDb(() => Promise.resolve([])),
    );
    return app.inject({
      method: "OPTIONS",
      url: "/graphql",
      headers: { origin, "access-control-request-method": "POST" },
    });
  };

  it("allows the web app with credentials", async () => {
    const response = await preflight("http://localhost:5173");
    expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
  });

  it("does not allow other origins", async () => {
    const response = await preflight("https://evil.example");
    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
