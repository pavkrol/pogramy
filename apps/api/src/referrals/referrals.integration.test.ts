import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  graphql,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
} from "../../test/harness.js";

let t: TestApp;

beforeAll(async () => {
  t = await startApp();
});

afterEach(async () => {
  await resetDatabase(t.db);
});

afterAll(async () => {
  await t.app.close();
});

let olaCookie: string;
let olaId: string;
let kubaCookie: string;

const onboard = async (email: string, displayName: string) =>
  (
    await t.db.player.update({
      where: { email },
      data: { onboardedAt: new Date(), displayName, level: "C1_B3" },
    })
  ).id;

const call = async <T>(query: string, variables: Record<string, unknown>, cookie?: string) => {
  const response = await graphql<T>(t.app, query, variables, cookie);
  return { data: response.data, code: response.errors?.[0]?.extensions.code };
};

const LINK = `query { me { referralLink { id url } } }`;
const REGENERATE = `mutation { regenerateReferralLink { id url } }`;
const PREVIEW = `query ($token: String!) { referral(token: $token) { valid creator { displayName } } }`;
const ACCEPT = `mutation ($token: String!) { acceptReferralAsFriend(token: $token) }`;

interface Link {
  id: string;
  url: string;
}

const linkOf = async (cookie: string) =>
  (await call<{ me: { referralLink: Link } }>(LINK, {}, cookie)).data?.me.referralLink;

const tokenOf = (link: Link | undefined) => link?.url.split("/i/")[1] ?? "";

beforeEach(async () => {
  olaCookie = await signInCookie(t, "ola@example.com");
  olaId = await onboard("ola@example.com", "Ola");
  kubaCookie = await signInCookie(t, "kuba@example.com");
  await onboard("kuba@example.com", "Kuba");
});

describe("invite links (REF-01…04, D-103)", () => {
  it("keeps one permanent link with at least 128 random bits", async () => {
    const first = await linkOf(olaCookie);
    expect(first?.url).toMatch(/\/i\/[A-Za-z0-9_-]{22}$/);
    expect((await linkOf(olaCookie))?.id).toBe(first?.id);
  });

  it("shows only the creator's public profile, also without a session (SR-PRIV-04)", async () => {
    const token = tokenOf(await linkOf(olaCookie));

    expect((await call(PREVIEW, { token })).data).toEqual({
      referral: { valid: true, creator: { displayName: "Ola" } },
    });
    expect((await call(PREVIEW, { token: "unknown" })).data).toEqual({
      referral: { valid: false, creator: null },
    });
  });

  it("stops the previous link when a new one is made", async () => {
    const old = tokenOf(await linkOf(olaCookie));
    const fresh = (await call<{ regenerateReferralLink: Link }>(REGENERATE, {}, olaCookie)).data
      ?.regenerateReferralLink;

    expect(tokenOf(fresh)).not.toBe(old);
    expect((await call(PREVIEW, { token: old })).data).toEqual({
      referral: { valid: false, creator: null },
    });
    expect((await linkOf(olaCookie))?.id).toBe(fresh?.id);
  });

  it("sends a friend request and keeps the link usable for others", async () => {
    const token = tokenOf(await linkOf(olaCookie));

    expect((await call(ACCEPT, { token }, kubaCookie)).data).toEqual({
      acceptReferralAsFriend: true,
    });
    expect(
      await t.db.friendRequest.count({ where: { receiverId: olaId, status: "PENDING" } }),
    ).toBe(1);
    expect((await call(PREVIEW, { token })).data).toMatchObject({ referral: { valid: true } });
  });

  it("sends nothing for the creator's own link, across a block or for a suspended creator", async () => {
    const token = tokenOf(await linkOf(olaCookie));
    expect((await call(ACCEPT, { token }, olaCookie)).data).toEqual({
      acceptReferralAsFriend: false,
    });

    const kubaId = (await t.db.player.findUniqueOrThrow({ where: { email: "kuba@example.com" } }))
      .id;
    await t.db.block.create({ data: { blockerId: olaId, blockedId: kubaId } });
    expect((await call(ACCEPT, { token }, kubaCookie)).data).toEqual({
      acceptReferralAsFriend: false,
    });

    await t.db.player.update({ where: { id: olaId }, data: { suspendedAt: new Date() } });
    expect((await call(PREVIEW, { token })).data).toEqual({
      referral: { valid: false, creator: null },
    });
  });
});
