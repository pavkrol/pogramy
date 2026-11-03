import { describe, expect, it } from "vitest";

import { closedNote, otherPlayerName } from "./other-player";

const kuba = { displayName: "Kuba", isDeleted: false, isUnavailable: false };

describe("otherPlayerName (D-086)", () => {
  it("names a closed account neutrally", () => {
    expect(otherPlayerName(kuba)).toBe("Kuba");
    expect(otherPlayerName({ ...kuba, isUnavailable: true })).toBe("Konto niedostępne");
    expect(otherPlayerName({ ...kuba, isDeleted: true, isUnavailable: true })).toBe(
      "Usunięte konto",
    );
  });
});

describe("closedNote (D-046, D-086)", () => {
  it("tells only the player who blocked about the block", () => {
    expect(closedNote({ isBlockedByMe: true })).toBe(
      "Ten gracz jest zablokowany, więc nie można już pisać w tej rozmowie.",
    );
    expect(closedNote({ isBlockedByMe: false })).toBe("W tej rozmowie nie można już pisać.");
  });
});
