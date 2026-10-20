import { unwrapResolverError } from "@apollo/server/errors";
import type { FastifyBaseLogger } from "fastify";
import { GraphQLError, type GraphQLFormattedError } from "graphql";
import type { ZodType } from "zod";

import { Prisma } from "../generated/prisma/client.js";
import type { ErrorCode } from "./generated/resolvers-types.js";

export class DomainError extends GraphQLError {
  constructor(code: ErrorCode, message: string = code, extensions: Record<string, unknown> = {}) {
    super(message, { extensions: { ...extensions, code } });
  }
}

const CONSTRAINT_CODES: Readonly<Record<string, ErrorCode>> = {
  invitations_invitee_accepted_overlap_excl: "SLOT_TAKEN", // D-027
};

const CHECK_VIOLATION = "23514";

interface PostgresCause {
  originalCode?: string;
  originalMessage?: string;
  constraint?: { index?: string };
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const textOf = (value: unknown) => (typeof value === "string" ? value : undefined);

// The driver adapter's error is untyped in Prisma's meta, so it is read field by field.
const postgresCause = (error: Prisma.PrismaClientKnownRequestError): PostgresCause | undefined => {
  const adapterError = error.meta?.driverAdapterError;
  if (!isObject(adapterError) || !isObject(adapterError.cause)) {
    return undefined;
  }
  const { cause } = adapterError;
  return {
    originalCode: textOf(cause.originalCode),
    originalMessage: textOf(cause.originalMessage),
    constraint: isObject(cause.constraint) ? { index: textOf(cause.constraint.index) } : undefined,
  };
};

const constraintName = (cause: PostgresCause): string | undefined =>
  cause.constraint?.index ?? /constraint "([^"]+)"/.exec(cause.originalMessage ?? "")?.[1];

export const toDomainError = (error: unknown): DomainError | undefined => {
  if (error instanceof DomainError) {
    return error;
  }
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return undefined;
  }
  if (error.code === "P2025") {
    return new DomainError("NOT_FOUND");
  }

  const cause = postgresCause(error);
  if (!cause) {
    return undefined;
  }
  const mapped = CONSTRAINT_CODES[constraintName(cause) ?? ""];
  if (mapped) {
    return new DomainError(mapped);
  }
  if (cause.originalCode === CHECK_VIOLATION) {
    return new DomainError("VALIDATION_FAILED");
  }
  return undefined;
};

export const parseInput = <T>(schema: ZodType<T>, input: unknown): T => {
  const result = schema.safeParse(input);
  if (result.success) {
    return result.data;
  }
  throw new DomainError("VALIDATION_FAILED", "Invalid input", {
    fields: result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
  });
};

// Postgres error details carry row values (ids, emails), so they never reach logs (SR-DATA-02).
const loggable = (error: unknown): Record<string, unknown> => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const cause = postgresCause(error);
    return {
      name: error.name,
      code: error.code,
      model: error.meta?.modelName,
      postgresCode: cause?.originalCode,
      constraint: cause && constraintName(cause),
    };
  }
  if (error instanceof Error) {
    return { name: error.name, message: error.message, stack: error.stack };
  }
  return { value: String(error) };
};

export const createFormatError =
  (production: boolean, log: FastifyBaseLogger) =>
  (formatted: GraphQLFormattedError, error: unknown): GraphQLFormattedError => {
    const original = unwrapResolverError(error);
    if (original instanceof DomainError) {
      return formatted;
    }

    const domain = toDomainError(original);
    if (domain) {
      return { message: domain.message, path: formatted.path, extensions: domain.extensions };
    }
    if (formatted.extensions?.code !== "INTERNAL_SERVER_ERROR") {
      return formatted;
    }

    log.error({ error: loggable(original) }, "unexpected GraphQL error");
    return production
      ? {
          message: "Internal server error",
          path: formatted.path,
          extensions: { code: "INTERNAL_SERVER_ERROR" },
        }
      : formatted;
  };
