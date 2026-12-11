import { afterEach, describe, expect, it } from "vitest";

import { forgetReferral, pendingReferral, rememberReferral } from "./referral";

describe("pending referral", () => {
  afterEach(forgetReferral);

  it("remembers the last opened link until it is forgotten", () => {
    expect(pendingReferral()).toBeUndefined();
    rememberReferral("first");
    rememberReferral("second");
    expect(pendingReferral()).toBe("second");
    forgetReferral();
    expect(pendingReferral()).toBeUndefined();
  });
});
