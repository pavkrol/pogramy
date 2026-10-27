import { describe, expect, it } from "vitest";

import { pluralForm } from "./plural";

const WAITING = { one: "czeka", few: "czekają", many: "czeka" };

describe("pluralForm", () => {
  it.each([
    [1, "czeka"],
    [2, "czekają"],
    [4, "czekają"],
    [5, "czeka"],
    [12, "czeka"],
    [22, "czekają"],
  ])("%i → %s", (count, form) => {
    expect(pluralForm(count, WAITING)).toBe(form);
  });
});
