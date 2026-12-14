import { describe, expect, it } from "vitest";

import { GraphQLRequestError } from "./client";
import { classifyFailure, isUnhandledFailure } from "./failures";

describe("classifyFailure", () => {
  it("reports a server error with its status", () => {
    expect(classifyFailure(new GraphQLRequestError(undefined, 503), true)).toEqual({
      kind: "server",
      status: 503,
    });
  });

  it("tells offline from an unreachable server when no response arrived", () => {
    const failed = new TypeError("Failed to fetch");

    expect(classifyFailure(failed, false)).toEqual({ kind: "offline" });
    expect(classifyFailure(failed, true)).toEqual({ kind: "unreachable" });
  });

  it("tells the general limit on actions apart (SR-API-04)", () => {
    expect(classifyFailure(new GraphQLRequestError("TOO_MANY_REQUESTS", 429), true)).toEqual({
      kind: "busy",
    });
  });

  it("treats anything else as a server error without a code", () => {
    expect(classifyFailure(new Error("render failed"), true)).toEqual({ kind: "server" });
  });
});

describe("isUnhandledFailure (D-077)", () => {
  it("leaves codes the API defines and too many attempts to the screen", () => {
    expect(isUnhandledFailure(new GraphQLRequestError("DUPLICATE_INVITATION", undefined))).toBe(
      false,
    );
    expect(isUnhandledFailure(new GraphQLRequestError(undefined, 429))).toBe(false);
  });

  it("sends network, server and unexpected errors to the shared toast", () => {
    expect(isUnhandledFailure(new TypeError("Failed to fetch"))).toBe(true);
    expect(isUnhandledFailure(new GraphQLRequestError(undefined, 502))).toBe(true);
    expect(isUnhandledFailure(new GraphQLRequestError("INTERNAL_SERVER_ERROR", undefined))).toBe(
      true,
    );
    expect(isUnhandledFailure(new GraphQLRequestError("TOO_MANY_REQUESTS", 429))).toBe(true);
  });
});
