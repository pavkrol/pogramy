import type { FastifyBaseLogger } from "fastify";
import { GraphQLError, type GraphQLFormattedError } from "graphql";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { Prisma } from "../generated/prisma/client.js";
import { createFormatError, DomainError, parseInput } from "./errors.js";

const internal: GraphQLFormattedError = {
  message: "Cannot read properties of undefined",
  path: ["me"],
  extensions: { code: "INTERNAL_SERVER_ERROR", stacktrace: ["TypeError: …"] },
};

function formatter(production: boolean) {
  const log = { error: vi.fn() };
  return { format: createFormatError(production, log as unknown as FastifyBaseLogger), log };
}

function prismaError(code: string, meta: Record<string, unknown> = {}) {
  return new Prisma.PrismaClientKnownRequestError("prisma message", {
    code,
    clientVersion: "test",
    meta,
  });
}

describe("parseInput", () => {
  const schema = z.object({ body: z.string().max(5) });

  it("returns valid input", () => {
    expect(parseInput(schema, { body: "hi" })).toEqual({ body: "hi" });
  });

  it("throws VALIDATION_FAILED with the invalid fields", () => {
    try {
      parseInput(schema, { body: "too long" });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(DomainError);
      expect((error as DomainError).extensions).toMatchObject({
        code: "VALIDATION_FAILED",
        fields: [{ path: "body" }],
      });
    }
  });
});

describe("formatError", () => {
  it("passes domain errors through", () => {
    const { format } = formatter(true);
    const formatted = { message: "SLOT_TAKEN", extensions: { code: "SLOT_TAKEN" } };
    expect(format(formatted, new DomainError("SLOT_TAKEN"))).toBe(formatted);
  });

  it("maps a missing record to NOT_FOUND", () => {
    const { format } = formatter(true);
    expect(format(internal, prismaError("P2025")).extensions?.code).toBe("NOT_FOUND");
  });

  it("hides unexpected errors in production and logs them (SR-API-02)", () => {
    const { format, log } = formatter(true);
    const result = format(internal, new TypeError("Cannot read properties of undefined"));
    expect(result).toEqual({
      message: "Internal server error",
      path: ["me"],
      extensions: { code: "INTERNAL_SERVER_ERROR" },
    });
    expect(log.error).toHaveBeenCalledOnce();
  });

  it("keeps unexpected errors visible in development", () => {
    const { format } = formatter(false);
    expect(format(internal, new TypeError("boom"))).toBe(internal);
  });

  it("never logs Postgres row details (SR-DATA-02)", () => {
    const { format, log } = formatter(true);
    const error = prismaError("P2002", {
      driverAdapterError: {
        cause: {
          originalCode: "23505",
          constraint: { index: "players_email_key" },
          detail: "Key (email)=(ola@example.com) already exists.",
        },
      },
    });
    format(internal, error);
    expect(JSON.stringify(log.error.mock.calls)).not.toContain("ola@example.com");
    expect(JSON.stringify(log.error.mock.calls)).toContain("players_email_key");
  });

  it("leaves Apollo's own errors alone", () => {
    const { format } = formatter(true);
    const formatted = {
      message: "Unknown field",
      extensions: { code: "GRAPHQL_VALIDATION_FAILED" },
    };
    expect(format(formatted, new GraphQLError("Unknown field"))).toBe(formatted);
  });
});
