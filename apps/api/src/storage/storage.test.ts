import { describe, expect, it } from "vitest";

import { createR2Storage, r2Endpoint } from "./storage.js";

describe("R2 storage (D-108)", () => {
  it("uses the jurisdiction's endpoint when the bucket has one", () => {
    expect(r2Endpoint("abc")).toBe("https://abc.r2.cloudflarestorage.com");
    expect(r2Endpoint("abc", "eu")).toBe("https://abc.eu.r2.cloudflarestorage.com");
  });

  it("signs a link that stays the same for the whole UTC day and lasts two days", async () => {
    const storage = createR2Storage(r2Endpoint("abc", "eu"), "key-id", "secret", "photos");
    const morning = await storage.urlFor("photos/x/512.webp", new Date("2026-12-18T06:00:00Z"));
    const evening = await storage.urlFor("photos/x/512.webp", new Date("2026-12-18T22:00:00Z"));
    const nextDay = await storage.urlFor("photos/x/512.webp", new Date("2026-12-19T06:00:00Z"));

    const url = new URL(morning);
    expect(url.origin).toBe("https://abc.eu.r2.cloudflarestorage.com");
    expect(url.pathname).toBe("/photos/photos/x/512.webp");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("172800");
    expect(url.searchParams.get("X-Amz-Signature")).toBeTruthy();
    expect(evening).toBe(morning);
    expect(nextDay).not.toBe(morning);
  });
});
