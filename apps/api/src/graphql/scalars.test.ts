import { describe, expect, it } from "vitest";

import { DateScalar, DateTimeScalar, LocalTimeScalar } from "./scalars.js";

describe("DateTime", () => {
  it("round-trips an ISO instant in UTC", () => {
    const date = DateTimeScalar.parseValue("2026-09-24T18:30:00+02:00");
    expect(DateTimeScalar.serialize(date)).toBe("2026-09-24T16:30:00.000Z");
  });

  it.each(["2026-09-24", "2026-09-24T18:30:00", "not a date", 1727195400000])(
    "rejects %j",
    (value) => {
      expect(() => DateTimeScalar.parseValue(value)).toThrow("Invalid DateTime");
    },
  );
});

describe("Date", () => {
  it("accepts a calendar date", () => {
    expect(DateScalar.parseValue("2028-02-29")).toBe("2028-02-29");
  });

  it.each(["2026-02-29", "2026-13-01", "2026-9-24", "2026-09-24T00:00:00Z"])(
    "rejects %j",
    (value) => {
      expect(() => DateScalar.parseValue(value)).toThrow("Invalid Date");
    },
  );
});

describe("LocalTime", () => {
  it.each([
    ["00:00", 0],
    ["18:30", 1110],
    ["24:00", 1440],
  ])("maps %s to %i minutes and back", (text, minutes) => {
    expect(LocalTimeScalar.parseValue(text)).toBe(minutes);
    expect(LocalTimeScalar.serialize(minutes)).toBe(text);
  });

  it.each(["24:01", "18:60", "8:00", "18:30:00"])("rejects %j", (value) => {
    expect(() => LocalTimeScalar.parseValue(value)).toThrow("Invalid LocalTime");
  });

  it.each([-1, 1441, 90.5])("does not serialize %j", (value) => {
    expect(() => LocalTimeScalar.serialize(value)).toThrow("Invalid LocalTime");
  });
});
