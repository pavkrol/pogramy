import { describe, expect, it } from "vitest";

import { detectLocale } from "./locale";

describe("detectLocale", () => {
  it("keeps a saved choice", () => {
    expect(detectLocale("en", ["pl-PL"])).toBe("en");
  });

  it("uses Polish only for a Polish browser", () => {
    expect(detectLocale(null, ["pl-PL", "en"])).toBe("pl");
    expect(detectLocale("de", ["de-DE", "pl"])).toBe("en");
    expect(detectLocale(undefined, [])).toBe("en");
  });
});
