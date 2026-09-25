import { GraphQLError, GraphQLScalarType, Kind, type ValueNode } from "graphql";

// Internal representations (see codegen.ts in @pogramy/graphql-schema):
// - DateTime: JS Date (UTC instant) ↔ ISO 8601 string
// - Date: "YYYY-MM-DD" local calendar date (Europe/Warsaw) ↔ the same string
// - LocalTime: minutes from midnight (0–1440) ↔ "HH:mm"; "24:00" is the end of the day

function invalid(scalar: string, value: unknown): GraphQLError {
  return new GraphQLError(`Invalid ${scalar}: ${JSON.stringify(value)}`, {
    extensions: { code: "VALIDATION_FAILED" },
  });
}

function stringLiteral(scalar: string, ast: ValueNode): string {
  if (ast.kind !== Kind.STRING) throw invalid(scalar, ast.kind);
  return ast.value;
}

// ─── DateTime ─────────────────────────────────────────────────────────────────

const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

function parseDateTime(value: unknown): Date {
  if (typeof value !== "string" || !ISO_DATE_TIME.test(value)) throw invalid("DateTime", value);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw invalid("DateTime", value);
  return date;
}

export const DateTimeScalar = new GraphQLScalarType<Date, string>({
  name: "DateTime",
  serialize(value) {
    if (!(value instanceof Date) || Number.isNaN(value.getTime())) throw invalid("DateTime", value);
    return value.toISOString();
  },
  parseValue: parseDateTime,
  parseLiteral: (ast) => parseDateTime(stringLiteral("DateTime", ast)),
});

// ─── Date ─────────────────────────────────────────────────────────────────────

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDate(value: unknown): string {
  if (typeof value !== "string") throw invalid("Date", value);
  const match = ISO_DATE.exec(value);
  if (!match) throw invalid("Date", value);
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  // Rejects dates such as 2026-02-30 that Date would silently roll over.
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) throw invalid("Date", value);
  return value;
}

export const DateScalar = new GraphQLScalarType<string, string>({
  name: "Date",
  serialize: parseDate,
  parseValue: parseDate,
  parseLiteral: (ast) => parseDate(stringLiteral("Date", ast)),
});

// ─── LocalTime ────────────────────────────────────────────────────────────────

const MINUTES_PER_DAY = 24 * 60;
const LOCAL_TIME = /^(\d{2}):(\d{2})$/;

function parseLocalTime(value: unknown): number {
  if (typeof value !== "string") throw invalid("LocalTime", value);
  const match = LOCAL_TIME.exec(value);
  if (!match) throw invalid("LocalTime", value);
  const [hours, minutes] = [Number(match[1]), Number(match[2])];
  if (minutes > 59) throw invalid("LocalTime", value);
  const total = hours * 60 + minutes;
  if (total > MINUTES_PER_DAY) throw invalid("LocalTime", value);
  return total;
}

function serializeLocalTime(value: unknown): string {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > MINUTES_PER_DAY
  ) {
    throw invalid("LocalTime", value);
  }
  const hours = String(Math.floor(value / 60)).padStart(2, "0");
  const minutes = String(value % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export const LocalTimeScalar = new GraphQLScalarType<number, string>({
  name: "LocalTime",
  serialize: serializeLocalTime,
  parseValue: parseLocalTime,
  parseLiteral: (ast) => parseLocalTime(stringLiteral("LocalTime", ast)),
});
