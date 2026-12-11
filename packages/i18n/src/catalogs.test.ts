import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const catalog = (locale: string) =>
  readFileSync(new URL(`../locales/${locale}.po`, import.meta.url), "utf8");

// The empty msgid at the top is the file header, not a message.
const untranslated = (po: string) =>
  [...po.matchAll(/msgid "((?:[^"\\]|\\.)+)"\nmsgstr ""/g)].map(([, id]) => id);

describe("catalogs (D-104)", () => {
  it("has an English text for every message", () => {
    expect(untranslated(catalog("en"))).toEqual([]);
  });
});
