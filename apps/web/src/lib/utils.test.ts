import { describe, expect, it } from "vitest";

import { cn } from "./utils";

describe("cn", () => {
  it("keeps a token font size next to a colour", () => {
    expect(cn("text-body", "text-foreground")).toBe("text-body text-foreground");
  });

  it("still merges conflicting font sizes", () => {
    expect(cn("text-body", "text-caption")).toBe("text-caption");
  });
});
