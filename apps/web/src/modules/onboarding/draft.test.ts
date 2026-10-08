import { afterEach, describe, expect, it } from "vitest";

import { clearDraft, loadDraft, saveDraft } from "./draft";

const PLAYER = "player-1";

afterEach(() => {
  sessionStorage.clear();
});

describe("onboarding draft", () => {
  it("restores the step and answers saved before a reload", () => {
    saveDraft(PLAYER, {
      step: 2,
      values: { displayName: "Pablo", preferredSide: "LEFT", playingSince: "2023-03-01" },
    });
    expect(loadDraft(PLAYER)).toEqual({
      step: 2,
      values: { displayName: "Pablo", preferredSide: "LEFT", playingSince: "2023-03-01" },
    });
  });

  it("drops answers that no longer pass validation", () => {
    sessionStorage.setItem(
      `onboarding-draft:${PLAYER}`,
      JSON.stringify({ step: 7, values: { level: "Z", playingSince: "", displayName: "Pablo" } }),
    );
    expect(loadDraft(PLAYER)).toEqual({ step: 1, values: { displayName: "Pablo" } });
  });

  it("ignores a broken entry and another player's draft", () => {
    sessionStorage.setItem(`onboarding-draft:${PLAYER}`, "{not json");
    expect(loadDraft(PLAYER)).toBeUndefined();
    saveDraft("someone-else", { step: 3, values: {} });
    expect(loadDraft(PLAYER)).toBeUndefined();
  });

  it("is gone after clearing", () => {
    saveDraft(PLAYER, { step: 3, values: {} });
    clearDraft(PLAYER);
    expect(loadDraft(PLAYER)).toBeUndefined();
  });
});
