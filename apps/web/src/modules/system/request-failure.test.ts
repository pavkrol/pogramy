import { describe, expect, it } from "vitest";

import { AuthRequestError } from "@/shared/session/auth-request";

import { classifyFailure } from "./request-failure";

describe("classifyFailure", () => {
  it("reports a server error with its status", () => {
    expect(classifyFailure(new AuthRequestError(undefined, 503), true)).toEqual({
      kind: "server",
      status: 503,
    });
  });

  it("tells offline from an unreachable server when no response arrived", () => {
    const failed = new TypeError("Failed to fetch");

    expect(classifyFailure(failed, false)).toEqual({ kind: "offline" });
    expect(classifyFailure(failed, true)).toEqual({ kind: "unreachable" });
  });

  it("treats anything else as a server error without a code", () => {
    expect(classifyFailure(new Error("render failed"), true)).toEqual({ kind: "server" });
  });
});
