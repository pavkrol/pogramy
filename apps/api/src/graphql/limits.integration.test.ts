import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { resetDatabase, signInCookie, startApp, type TestApp } from "../../test/harness.js";
import { MAX_DEPTH, MAX_FIELDS, MAX_TOKENS } from "./limits.js";

let t: TestApp;

// A fresh app per test: the rate limiter lives in the app.
beforeEach(async () => {
  t = await startApp();
});

afterEach(async () => {
  await resetDatabase(t.db);
  await t.app.close();
});

interface Failure {
  status: number;
  codes: (string | undefined)[];
}

const send = async (
  query: string,
  { cookie, ip }: { cookie?: string; ip?: string } = {},
): Promise<Failure> => {
  const response = await t.app.inject({
    method: "POST",
    url: "/graphql",
    headers: cookie ? { cookie } : {},
    payload: { query },
    ...(ip && { remoteAddress: ip }),
  });
  const body = response.json<{ errors?: { extensions?: { code?: string } }[] }>();
  return {
    status: response.statusCode,
    codes: (body.errors ?? []).map((error) => error.extensions?.code),
  };
};

const repeated = (count: number, field: string) =>
  Array.from({ length: count }, (_, index) => `a${index}: ${field}`).join(" ");

const SET_LOCALE = "setLocale(locale: PL) { id }";
const UNKNOWN_ID = "00000000-0000-7000-8000-000000000000";

describe("query limits (SR-API-03)", () => {
  it("rejects a query deeper than the limit and accepts one at it", async () => {
    const nested = (levels: number) =>
      `query { invitation(id: "${UNKNOWN_ID}") { ${"previousInvitation { ".repeat(levels - 2)}id${" }".repeat(levels - 2)} } }`;
    const cookie = await signInCookie(t, "ola@example.com");

    expect((await send(nested(MAX_DEPTH), { cookie })).codes).toEqual([]);
    expect((await send(nested(MAX_DEPTH + 1), { cookie })).codes).toEqual([
      "GRAPHQL_VALIDATION_FAILED",
    ]);
  });

  it("counts aliased fields against the limit", async () => {
    const fields = MAX_FIELDS / 2;

    expect((await send(`query { ${repeated(fields, "clubs { id }")} }`)).codes).toEqual([]);
    expect((await send(`query { ${repeated(fields + 1, "clubs { id }")} }`)).codes).toEqual([
      "GRAPHQL_VALIDATION_FAILED",
    ]);
  });

  it("stops a document with too many tokens before validating it", async () => {
    const result = await send(`query { ${repeated(MAX_TOKENS, "__typename")} }`);

    expect(result.status).toBe(400);
    expect(result.codes).toEqual(["GRAPHQL_PARSE_FAILED"]);
  });

  it("does not take batched requests", async () => {
    const response = await t.app.inject({
      method: "POST",
      url: "/graphql",
      payload: [{ query: "{ __typename }" }, { query: "{ __typename }" }],
    });

    expect(response.statusCode).toBe(400);
  });
});

describe("mutation rate limits (SR-API-04)", () => {
  it("limits mutations per player, counting aliases, and a refusal uses up nothing", async () => {
    const cookie = await signInCookie(t, "ola@example.com");

    const refused = await send(`mutation { ${repeated(61, SET_LOCALE)} }`, { cookie });
    expect(refused).toEqual({ status: 429, codes: ["TOO_MANY_REQUESTS"] });

    expect((await send(`mutation { ${repeated(60, SET_LOCALE)} }`, { cookie })).codes).toEqual([]);
    expect((await send(`mutation { ${SET_LOCALE} }`, { cookie })).codes).toEqual([
      "TOO_MANY_REQUESTS",
    ]);
  });

  it("limits friend requests more strictly, whether or not they succeed", async () => {
    const cookie = await signInCookie(t, "ola@example.com");
    const request = `mutation { sendFriendRequest(playerId: "${UNKNOWN_ID}") { id } }`;

    for (let index = 0; index < 20; index += 1) {
      expect((await send(request, { cookie })).codes).not.toContain("TOO_MANY_REQUESTS");
    }
    expect((await send(request, { cookie })).codes).toEqual(["TOO_MANY_REQUESTS"]);
    expect((await send(`mutation { ${SET_LOCALE} }`, { cookie })).codes).toEqual([]);
  });

  it("limits mutations per address across players", async () => {
    const ola = await signInCookie(t, "ola@example.com");
    const kuba = await signInCookie(t, "kuba@example.com");
    const ania = await signInCookie(t, "ania@example.com");

    await send(`mutation { ${repeated(60, SET_LOCALE)} }`, { cookie: ola });
    await send(`mutation { ${repeated(60, SET_LOCALE)} }`, { cookie: kuba });

    expect((await send(`mutation { ${SET_LOCALE} }`, { cookie: ania })).codes).toEqual([
      "TOO_MANY_REQUESTS",
    ]);
    expect(
      (await send(`mutation { ${SET_LOCALE} }`, { cookie: ania, ip: "203.0.113.7" })).codes,
    ).toEqual([]);
  });

  it("counts the shared demo account per visitor (D-106)", async () => {
    const cookie = await signInCookie(t, "demo@example.com");
    await t.db.player.update({ where: { email: "demo@example.com" }, data: { isDemo: true } });

    await send(`mutation { ${repeated(60, SET_LOCALE)} }`, { cookie, ip: "203.0.113.7" });

    expect((await send(`mutation { ${SET_LOCALE} }`, { cookie, ip: "203.0.113.7" })).codes).toEqual(
      ["TOO_MANY_REQUESTS"],
    );
    expect((await send(`mutation { ${SET_LOCALE} }`, { cookie, ip: "203.0.113.8" })).codes).toEqual(
      [],
    );
  });

  it("does not count queries", async () => {
    const cookie = await signInCookie(t, "ola@example.com");

    for (let index = 0; index < 3; index += 1) {
      expect((await send(`query { ${repeated(100, "me { id }")} }`, { cookie })).codes).toEqual([]);
    }
    expect((await send(`mutation { ${repeated(60, SET_LOCALE)} }`, { cookie })).codes).toEqual([]);
  });
});
