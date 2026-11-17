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
let kubaId: string;

const onboard = async (email: string, displayName: string) =>
  (
    await t.db.player.update({
      where: { email },
      data: { onboardedAt: new Date(), displayName, level: "C1_B3" },
    })
  ).id;

const call = async <T>(query: string, variables: Record<string, unknown>, cookie: string) => {
  const response = await graphql<T>(t.app, query, variables, cookie);
  return { data: response.data, code: response.errors?.[0]?.extensions.code };
};

const SEND = `mutation ($id: ID!) { sendFriendRequest(playerId: $id) { id status } }`;
const RESPOND = `mutation ($id: ID!, $accept: Boolean!) { respondToFriendRequest(id: $id, accept: $accept) { status } }`;
const CANCEL = `mutation ($id: ID!) { cancelFriendRequest(id: $id) { status } }`;
const REMOVE = `mutation ($id: ID!) { removeFriend(playerId: $id) }`;
const FOLLOW = `mutation ($id: ID!) { follow(playerId: $id) { id followedByMe } }`;
const UNFOLLOW = `mutation ($id: ID!) { unfollow(playerId: $id) { id followedByMe } }`;
const LISTS = `query { me {
  hasFriendRequests
  friendRequests { incoming { sender { displayName } } outgoing { receiver { displayName } } }
  friends { displayName } following { displayName } followers { displayName }
} }`;

interface Lists {
  me: {
    hasFriendRequests: boolean;
    friendRequests: {
      incoming: { sender: { displayName: string } }[];
      outgoing: { receiver: { displayName: string } }[];
    };
    friends: { displayName: string }[];
    following: { displayName: string }[];
    followers: { displayName: string }[];
  };
}

const listsOf = async (cookie: string) => (await call<Lists>(LISTS, {}, cookie)).data?.me;

const sendRequest = async (cookie: string, playerId: string) =>
  (
    await call<{ sendFriendRequest: { id: string; status: string } }>(
      SEND,
      { id: playerId },
      cookie,
    )
  ).data?.sendFriendRequest;

beforeEach(async () => {
  olaCookie = await signInCookie(t, "ola@example.com");
  olaId = await onboard("ola@example.com", "Ola");
  kubaCookie = await signInCookie(t, "kuba@example.com");
  kubaId = await onboard("kuba@example.com", "Kuba");
});

describe("friend requests (REL-01, REL-02, REL-03, D-101)", () => {
  it("lists a pending request on both sides and notifies the receiver", async () => {
    await sendRequest(olaCookie, kubaId);

    expect(await listsOf(kubaCookie)).toMatchObject({
      hasFriendRequests: true,
      friendRequests: { incoming: [{ sender: { displayName: "Ola" } }], outgoing: [] },
    });
    expect((await listsOf(olaCookie))?.friendRequests.outgoing).toEqual([
      { receiver: { displayName: "Kuba" } },
    ]);
    expect(
      await t.db.notification.count({
        where: { event: "FRIEND_REQUEST_RECEIVED", recipientId: kubaId, actorId: olaId },
      }),
    ).toBe(1);
  });

  it("accepting makes friends, removes following both ways and notifies the sender", async () => {
    await call(FOLLOW, { id: kubaId }, olaCookie);
    await call(FOLLOW, { id: olaId }, kubaCookie);
    const request = await sendRequest(olaCookie, kubaId);

    expect((await call(RESPOND, { id: request?.id, accept: true }, kubaCookie)).data).toEqual({
      respondToFriendRequest: { status: "ACCEPTED" },
    });
    expect(await listsOf(olaCookie)).toMatchObject({
      friends: [{ displayName: "Kuba" }],
      following: [],
      followers: [],
    });
    expect(
      await t.db.notification.count({
        where: { event: "FRIEND_REQUEST_ACCEPTED", recipientId: olaId, actorId: kubaId },
      }),
    ).toBe(1);
  });

  it("turns a request to someone who already sent one into a friendship", async () => {
    await sendRequest(olaCookie, kubaId);

    expect((await sendRequest(kubaCookie, olaId))?.status).toBe("ACCEPTED");
    expect((await listsOf(kubaCookie))?.friends).toEqual([{ displayName: "Ola" }]);
  });

  it("declines, cancels with the unread notification, and removes a friend", async () => {
    const declined = await sendRequest(olaCookie, kubaId);
    await call(RESPOND, { id: declined?.id, accept: false }, kubaCookie);
    expect((await listsOf(kubaCookie))?.hasFriendRequests).toBe(false);

    const cancelled = await sendRequest(olaCookie, kubaId);
    expect((await call(CANCEL, { id: cancelled?.id }, olaCookie)).data).toEqual({
      cancelFriendRequest: { status: "CANCELLED" },
    });
    expect(await t.db.notification.count({ where: { recipientId: kubaId, readAt: null } })).toBe(0);

    const accepted = await sendRequest(olaCookie, kubaId);
    await call(RESPOND, { id: accepted?.id, accept: true }, kubaCookie);
    await call(REMOVE, { id: olaId }, kubaCookie);
    expect((await listsOf(olaCookie))?.friends).toEqual([]);
  });

  it("lets only the receiver answer and only the sender cancel", async () => {
    const request = await sendRequest(olaCookie, kubaId);

    expect((await call(RESPOND, { id: request?.id, accept: true }, olaCookie)).code).toBe(
      "NOT_FOUND",
    );
    expect((await call(CANCEL, { id: request?.id }, kubaCookie)).code).toBe("NOT_FOUND");
  });

  it("refuses a request between friends and across a block (SR-AUTHZ-04)", async () => {
    const request = await sendRequest(olaCookie, kubaId);
    await call(RESPOND, { id: request?.id, accept: true }, kubaCookie);
    expect((await call(SEND, { id: kubaId }, olaCookie)).code).toBe("INVALID_STATE");

    await t.db.block.create({ data: { blockerId: kubaId, blockedId: olaId } });
    await t.db.friendship.deleteMany();
    expect((await call(SEND, { id: kubaId }, olaCookie)).code).toBe("NOT_FOUND");
    expect((await call(FOLLOW, { id: kubaId }, olaCookie)).code).toBe("NOT_FOUND");
  });
});

describe("following (REL-04, REL-05, D-012, D-101)", () => {
  it("follows without consent, shows the follower and unfollows", async () => {
    expect((await call(FOLLOW, { id: kubaId }, olaCookie)).data).toEqual({
      follow: { id: kubaId, followedByMe: true },
    });
    expect((await listsOf(kubaCookie))?.followers).toEqual([{ displayName: "Ola" }]);
    expect((await listsOf(olaCookie))?.following).toEqual([{ displayName: "Kuba" }]);

    expect((await call(UNFOLLOW, { id: kubaId }, olaCookie)).data).toEqual({
      unfollow: { id: kubaId, followedByMe: false },
    });
    expect((await listsOf(kubaCookie))?.followers).toEqual([]);
  });

  it("refuses following a friend and leaves suspended players out of the lists", async () => {
    const request = await sendRequest(olaCookie, kubaId);
    await call(RESPOND, { id: request?.id, accept: true }, kubaCookie);
    expect((await call(FOLLOW, { id: kubaId }, olaCookie)).code).toBe("INVALID_STATE");

    await t.db.player.update({ where: { id: kubaId }, data: { suspendedAt: new Date() } });
    expect((await listsOf(olaCookie))?.friends).toEqual([]);
  });
});
