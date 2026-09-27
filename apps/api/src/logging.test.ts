import type { FastifyRequest } from "fastify";
import { describe, expect, it } from "vitest";

import { serializeRequest, truncateIp } from "./logging.js";

describe("truncateIp", () => {
  it.each([
    ["83.24.117.42", "83.24.117.0"],
    ["::ffff:83.24.117.42", "83.24.117.0"],
    ["2a02:a31a:4142:8b00:1d2c:9a:7f3e:11", "2a02:a31a:4142:8b00::"],
    ["", "unknown"],
  ])("%s → %s", (ip, truncated) => {
    expect(truncateIp(ip)).toBe(truncated);
  });
});

describe("serializeRequest", () => {
  it("logs the path without the query string and a truncated client IP", () => {
    const request = {
      method: "GET",
      url: "/api/auth/verify-email?token=secret-token",
      host: "api.pogramy.app",
      ip: "83.24.117.42",
    } as FastifyRequest;

    const logged = serializeRequest(request);

    expect(logged).toEqual({
      method: "GET",
      path: "/api/auth/verify-email",
      host: "api.pogramy.app",
      clientIp: "83.24.117.0",
    });
    expect(JSON.stringify(logged)).not.toContain("secret-token");
  });
});
