import { describe, expect, it } from "vitest";

import { isOnboardingField, stepOfField } from "./onboarding-form";

describe("stepOfField", () => {
  it("finds the step that shows a field returned by the API", () => {
    expect(stepOfField("displayName")).toBe(1);
    expect(stepOfField("level")).toBe(2);
    expect(stepOfField("clubIds")).toBe(3);
  });
});

describe("isOnboardingField", () => {
  it("accepts only fields of the onboarding form", () => {
    expect(isOnboardingField("playingSince")).toBe(true);
    expect(isOnboardingField("email")).toBe(false);
  });
});
