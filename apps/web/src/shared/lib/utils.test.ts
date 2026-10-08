import { describe, expect, it } from "vitest";

import { cn } from "./utils";

describe("cn", () => {
  it("lets a later size override a size token", () => {
    expect(cn("size-icon-button rounded-full", "size-11")).toBe("rounded-full size-11");
    expect(cn("h-control-lg", "h-12")).toBe("h-12");
  });

  it("keeps a type style and a text colour together", () => {
    expect(cn("text-body-sm", "text-muted-foreground")).toBe("text-body-sm text-muted-foreground");
  });
});
