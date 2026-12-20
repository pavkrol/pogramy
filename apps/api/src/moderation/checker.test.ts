import { describe, expect, it } from "vitest";

import { resultOf } from "./checker.js";

describe("resultOf (SR-API-10)", () => {
  it("maps a complete answer and drops repeated categories", () => {
    expect(
      resultOf({
        stop_reason: "end_turn",
        parsed_output: {
          decision: "reject",
          categories: ["vulgar", "contact", "vulgar"],
          reason: "Profanity.",
        },
      }),
    ).toEqual({ decision: "REJECT", categories: ["VULGAR", "CONTACT"], reason: "Profanity." });
  });

  it("keeps the reason short", () => {
    const { reason } = resultOf({
      stop_reason: "end_turn",
      parsed_output: { decision: "review", categories: [], reason: "x".repeat(800) },
    });
    expect(reason).toHaveLength(500);
  });

  it("sends a refusal to review instead of asking again", () => {
    expect(resultOf({ stop_reason: "refusal", parsed_output: null }).decision).toBe("REVIEW");
  });

  it("never approves a cut-off or unparsed answer", () => {
    expect(() =>
      resultOf({
        stop_reason: "max_tokens",
        parsed_output: { decision: "allow", categories: [], reason: "" },
      }),
    ).toThrow();
    expect(() => resultOf({ stop_reason: "end_turn", parsed_output: null })).toThrow();
  });
});
