import { describe, expect, it } from "vitest";

import { visiblePages } from "./pagination";

describe("visiblePages", () => {
  it("shows every page when there are few", () => {
    expect(visiblePages(1, 3)).toEqual([1, 2, 3]);
  });

  it("keeps nine pages around the current one", () => {
    expect(visiblePages(1, 20)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(visiblePages(10, 20)).toEqual([6, 7, 8, 9, 10, 11, 12, 13, 14]);
    expect(visiblePages(20, 20)).toEqual([12, 13, 14, 15, 16, 17, 18, 19, 20]);
  });
});
