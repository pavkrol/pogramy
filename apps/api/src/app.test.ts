import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "./app.js";
import type { Db } from "./db.js";
import { parseEnv } from "./env.js";

const env = parseEnv({
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  DATABASE_URL: "postgresql://user:pass@localhost:5432/test",
});

function fakeDb(queryRaw: () => Promise<unknown>): Db {
  return { $queryRaw: vi.fn(queryRaw), $disconnect: vi.fn() } as unknown as Db;
}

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
});
