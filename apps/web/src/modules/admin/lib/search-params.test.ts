import { describe, expect, it } from "vitest";

import { nextSort, parseAdminSearch } from "./search-params";

describe("parseAdminSearch (D-087)", () => {
  it("keeps valid values and drops the rest", () => {
    expect(
      parseAdminSearch(
        { page: 3, q: " kuba ", status: "OPEN", sort: "STATUS", dir: "ASC", size: 50 },
        ["OPEN", "REJECTED"],
        ["STATUS"],
      ),
    ).toEqual({ page: 3, q: "kuba", status: "OPEN", sort: "STATUS", dir: "ASC", size: 50 });
    expect(
      parseAdminSearch({ page: 1, q: " ", status: "X", sort: "X", dir: "up" }, ["OPEN"], ["NAME"]),
    ).toEqual({
      page: undefined,
      q: undefined,
      status: undefined,
      sort: undefined,
      dir: undefined,
    });
  });
});

describe("nextSort", () => {
  const fallback = { key: "CREATED_AT", direction: "DESC" } as const;

  it("flips the sorted column and starts others ascending", () => {
    expect(nextSort(fallback, "NAME", fallback)).toEqual({
      sort: "NAME",
      dir: "ASC",
      page: undefined,
    });
    expect(nextSort({ key: "NAME", direction: "ASC" }, "NAME", fallback)).toEqual({
      sort: "NAME",
      dir: "DESC",
      page: undefined,
    });
  });

  it("drops the default order from the URL", () => {
    expect(nextSort({ key: "CREATED_AT", direction: "ASC" }, "CREATED_AT", fallback)).toEqual({
      sort: undefined,
      dir: undefined,
      page: undefined,
    });
  });
});
