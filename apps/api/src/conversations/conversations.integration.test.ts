import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  graphql,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
} from "../../test/harness.js";
import {
  deleteInactiveConversations,
  MAX_MESSAGES_BEFORE_REPLY,
  MAX_MESSAGES_PER_MINUTE,
  MAX_NEW_CONVERSATIONS_PER_DAY,
  pairOf,
} from "./service.js";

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

let viewerCookie: string;
let viewerId: string;
let annaCookie: string;
let annaId: string;
let clubId: string;

const onboard = async (email: string, clubIds: string[]) =>
  (
    await t.db.player.update({
      where: { email },
      data: {
        onboardedAt: new Date(),
        clubs: { create: clubIds.map((id) => ({ clubId: id })) },
      },
    })
  ).id;

const createPlayer = async (displayName: string, clubIds: string[] = []) =>
  (
    await t.db.player.create({
      data: {
        email: `${displayName.toLowerCase()}@example.com`,
        displayName,
        termsAcceptedAt: new Date(),
        onboardedAt: new Date(),
        clubs: { create: clubIds.map((id) => ({ clubId: id })) },
      },
    })
  ).id;

beforeEach(async () => {
  clubId = (await t.db.club.create({ data: { name: "Kortownia", city: "Gdynia" } })).id;
  viewerCookie = await signInCookie(t, "viewer@example.com");
  viewerId = await onboard("viewer@example.com", [clubId]);
  annaCookie = await signInCookie(t, "anna@example.com");
  annaId = await onboard("anna@example.com", [clubId]);
});

const SEND = `mutation ($playerId: ID!, $body: String!) {
  sendMessage(playerId: $playerId, body: $body) { id body author { id } }
}`;

const send = async (playerId: string, body: string, cookie = viewerCookie) => {
  const response = await graphql<{ sendMessage: { id: string; body: string } }>(
    t.app,
    SEND,
    { playerId, body },
    cookie,
  );
  return { message: response.data?.sendMessage, code: response.errors?.[0]?.extensions.code };
};

const CONVERSATION = `query ($playerId: ID!, $before: String) {
  conversation(playerId: $playerId) {
    id hasUnread canWrite isWaitingForReply
    otherPlayer { id isDeleted }
    entries(before: $before) {
      olderCursor newestCursor
      entries {
        __typename
        ... on Message { id body }
        ... on Invitation { id }
      }
    }
  }
}`;

interface ConversationData {
  id: string | null;
  hasUnread: boolean;
  canWrite: boolean;
  isWaitingForReply: boolean;
  otherPlayer: { id: string; isDeleted: boolean };
  entries: {
    olderCursor: string | null;
    newestCursor: string | null;
    entries: { __typename: string; id: string; body?: string | null }[];
  };
}

const conversation = async (playerId: string, cookie = viewerCookie, before?: string) => {
  const response = await graphql<{ conversation: ConversationData }>(
    t.app,
    CONVERSATION,
    { playerId, before },
    cookie,
  );
  return { conversation: response.data?.conversation, code: response.errors?.[0]?.extensions.code };
};

const list = async (cookie = viewerCookie) =>
  (
    await graphql<{
      conversations: {
        otherPlayer: { id: string };
        hasUnread: boolean;
        lastMessage: { body: string };
      }[];
    }>(t.app, "{ conversations { otherPlayer { id } hasUnread lastMessage { body } } }", {}, cookie)
  ).data?.conversations ?? [];

const hasUnreadMessages = async (cookie: string) =>
  (
    await graphql<{ me: { hasUnreadMessages: boolean } }>(
      t.app,
      "{ me { hasUnreadMessages } }",
      {},
      cookie,
    )
  ).data?.me.hasUnreadMessages;

const markRead = (playerId: string, cookie: string) =>
  graphql(
    t.app,
    "mutation ($playerId: ID!) { markConversationRead(playerId: $playerId) }",
    { playerId },
    cookie,
  );

describe("sendMessage and conversations (MSG-01, MSG-02, MSG-03)", () => {
  it("creates the conversation with the first message, unread only for the other player", async () => {
    expect((await conversation(annaId)).conversation?.id).toBeNull();
    expect((await send(annaId, "  Cześć! Gramy w czwartek?  ")).message?.body).toBe(
      "Cześć! Gramy w czwartek?",
    );

    expect(await list()).toEqual([
      {
        otherPlayer: { id: annaId },
        hasUnread: false,
        lastMessage: { body: "Cześć! Gramy w czwartek?" },
      },
    ]);
    expect((await list(annaCookie))[0]?.hasUnread).toBe(true);
    expect(await hasUnreadMessages(annaCookie)).toBe(true);
    expect(await hasUnreadMessages(viewerCookie)).toBe(false);

    await markRead(viewerId, annaCookie);
    expect(await hasUnreadMessages(annaCookie)).toBe(false);
    expect((await list(annaCookie))[0]?.hasUnread).toBe(false);
  });

  it("keeps one conversation per pair", async () => {
    await send(annaId, "Cześć!");
    await send(viewerId, "Hej!", annaCookie);
    expect(await t.db.conversation.count()).toBe(1);
    const row = await t.db.conversation.findFirstOrThrow();
    expect([row.playerLowId, row.playerHighId]).toEqual(Object.values(pairOf(viewerId, annaId)));
  });

  it("writes only to players of the viewer's clubs, friends, followed players or with an invitation (SR-AUTHZ-07)", async () => {
    const strangerId = await createPlayer("Obcy");
    const followedId = await createPlayer("Obserwowany");
    const invitedId = await createPlayer("Zaproszony");
    await t.db.follow.create({ data: { followerId: viewerId, followedId } });
    await t.db.invitation.create({
      data: {
        inviterId: invitedId,
        inviteeId: viewerId,
        clubId,
        slotStart: new Date(Date.now() + 86_400_000),
        slotEnd: new Date(Date.now() + 90_000_000),
      },
    });

    expect((await send(strangerId, "Cześć")).code).toBe("NOT_FOUND");
    expect((await conversation(strangerId)).code).toBe("NOT_FOUND");
    expect((await send(followedId, "Cześć")).code).toBeUndefined();
    expect((await send(invitedId, "Cześć")).code).toBeUndefined();
  });

  it("lets the other player always reply", async () => {
    const otherClubId = (await t.db.club.create({ data: { name: "Padlownia", city: "Gdynia" } }))
      .id;
    const followerCookie = await signInCookie(t, "fan@example.com");
    const followerId = await onboard("fan@example.com", [otherClubId]);
    await t.db.follow.create({ data: { followerId, followedId: viewerId } });

    await send(viewerId, "Hej, gramy razem?", followerCookie);
    expect((await send(followerId, "Pewnie!")).code).toBeUndefined();
  });

  it("does not write across a block and hides who blocked (D-046, SR-AUTHZ-04)", async () => {
    await send(annaId, "Cześć!");
    await t.db.block.create({ data: { blockerId: annaId, blockedId: viewerId } });
    expect((await send(annaId, "Halo?")).code).toBe("NOT_FOUND");
    expect((await send(viewerId, "Nie pisz.", annaCookie)).code).toBe("BLOCKED");
    expect((await conversation(annaId)).conversation?.canWrite).toBe(false);
  });

  it("limits messages before the first reply, unless friends or with an accepted game (D-081)", async () => {
    for (let index = 1; index <= MAX_MESSAGES_BEFORE_REPLY; index += 1) {
      expect((await send(annaId, `Wiadomość ${index}`)).code).toBeUndefined();
    }
    expect((await conversation(annaId)).conversation?.isWaitingForReply).toBe(true);
    expect((await send(annaId, "Jeszcze jedna")).code).toBe("WAITING_FOR_REPLY");

    await send(viewerId, "Hej!", annaCookie);
    expect((await send(annaId, "Jeszcze jedna")).code).toBeUndefined();

    const bartekId = await createPlayer("Bartek", [clubId]);
    await t.db.friendship.create({ data: pairOfFriends(viewerId, bartekId) });
    for (let index = 0; index <= MAX_MESSAGES_BEFORE_REPLY; index += 1) {
      expect((await send(bartekId, `Wiadomość ${index}`)).code).toBeUndefined();
    }
  });

  it("limits messages a minute and new conversations a day (SR-API-04)", async () => {
    await send(annaId, "Cześć!");
    const row = await t.db.conversation.findFirstOrThrow();
    await t.db.message.createMany({
      data: Array.from({ length: MAX_MESSAGES_PER_MINUTE }, () => ({
        conversationId: row.id,
        authorId: viewerId,
        body: "x",
      })),
    });
    await send(viewerId, "Hej!", annaCookie);
    expect((await send(annaId, "Za dużo")).code).toBe("RATE_LIMITED");

    await t.db.message.deleteMany({});
    const others = await Promise.all(
      Array.from({ length: MAX_NEW_CONVERSATIONS_PER_DAY }, (_, index) =>
        createPlayer(`Gracz${index}`, [clubId]),
      ),
    );
    for (const otherId of others) {
      const conversationRow = await t.db.conversation.create({ data: pairOf(viewerId, otherId) });
      await t.db.message.create({
        data: {
          conversationId: conversationRow.id,
          authorId: viewerId,
          body: "x",
          createdAt: new Date(Date.now() - 2 * 3_600_000),
        },
      });
    }
    const lastId = await createPlayer("Ostatni", [clubId]);
    expect((await send(lastId, "Cześć")).code).toBe("RATE_LIMITED");
  });

  it("validates the body: not empty, at most 1000 characters", async () => {
    expect((await send(annaId, "   ")).code).toBe("VALIDATION_FAILED");
    expect((await send(annaId, "x".repeat(1001))).code).toBe("VALIDATION_FAILED");
    expect((await send(annaId, "x".repeat(1000))).code).toBeUndefined();
  });

  it("lists only the viewer's conversations (SR-AUTHZ-03)", async () => {
    const bartekCookie = await signInCookie(t, "bartek@example.com");
    await onboard("bartek@example.com", [clubId]);
    await send(annaId, "Hej Ania!", bartekCookie);
    expect(await list()).toEqual([]);
  });
});

const pairOfFriends = (a: string, b: string) => {
  const { playerLowId, playerHighId } = pairOf(a, b);
  return { playerAId: playerLowId, playerBId: playerHighId };
};

describe("conversation entries (MSG-02, D-081)", () => {
  it("pages 20 newest entries with invitations between messages, oldest first", async () => {
    const row = await t.db.conversation.create({ data: pairOf(viewerId, annaId) });
    const start = Date.now() - 3_600_000;
    await t.db.message.createMany({
      data: Array.from({ length: 25 }, (_, index) => ({
        conversationId: row.id,
        authorId: index % 2 ? viewerId : annaId,
        body: `Wiadomość ${index}`,
        createdAt: new Date(start + index * 60_000),
      })),
    });
    const invitation = await t.db.invitation.create({
      data: {
        inviterId: annaId,
        inviteeId: viewerId,
        clubId,
        slotStart: new Date(Date.now() + 86_400_000),
        slotEnd: new Date(Date.now() + 90_000_000),
        createdAt: new Date(start + 22 * 60_000 + 30_000),
      },
    });

    const first = (await conversation(annaId)).conversation?.entries;
    expect(first?.entries).toHaveLength(20);
    expect(first?.entries.at(-1)?.body).toBe("Wiadomość 24");
    expect(first?.entries.find((entry) => entry.__typename === "Invitation")?.id).toBe(
      invitation.id,
    );
    expect(first?.olderCursor).not.toBeNull();

    const older = (await conversation(annaId, viewerCookie, first?.olderCursor ?? "")).conversation
      ?.entries;
    expect(older?.entries.map((entry) => entry.body)).toEqual(
      Array.from({ length: 6 }, (_, index) => `Wiadomość ${index}`),
    );
    expect(older?.olderCursor).toBeNull();

    await send(viewerId, "Nowa", annaCookie);
    const after = await graphql<{ conversation: { entriesAfter: { body: string }[] } }>(
      t.app,
      `
        query ($playerId: ID!, $after: String!) {
          conversation(playerId: $playerId) {
            entriesAfter(after: $after) {
              ... on Message {
                body
              }
            }
          }
        }
      `,
      { playerId: annaId, after: first?.newestCursor },
      viewerCookie,
    );
    expect(after.data?.conversation.entriesAfter).toEqual([{ body: "Nowa" }]);
  });

  it("shows invitations before the first message", async () => {
    await t.db.invitation.create({
      data: {
        inviterId: viewerId,
        inviteeId: annaId,
        clubId,
        slotStart: new Date(Date.now() + 86_400_000),
        slotEnd: new Date(Date.now() + 90_000_000),
      },
    });
    const view = (await conversation(annaId)).conversation;
    expect(view?.id).toBeNull();
    expect(view?.entries.entries.map((entry) => entry.__typename)).toEqual(["Invitation"]);
  });

  it("rejects a malformed cursor", async () => {
    expect((await conversation(annaId, viewerCookie, "nonsense")).code).toBe("VALIDATION_FAILED");
  });
});

describe("deleted accounts and retention (D-081)", () => {
  it("keeps the conversation read-only, without the deleted player's messages", async () => {
    await send(annaId, "Cześć!");
    await send(viewerId, "Hej!", annaCookie);
    await t.db.player.update({ where: { id: annaId }, data: { deletedAt: new Date() } });
    await t.db.message.updateMany({ where: { authorId: annaId }, data: { body: null } });

    const view = (await conversation(annaId)).conversation;
    expect(view?.otherPlayer.isDeleted).toBe(true);
    expect(view?.canWrite).toBe(false);
    expect(view?.entries.entries.map((entry) => entry.body)).toEqual(["Cześć!", null]);
    expect((await send(annaId, "Halo?")).code).toBe("NOT_FOUND");
  });

  it("deletes conversations without a new message for 12 months", async () => {
    await send(annaId, "Cześć!");
    const bartekId = await createPlayer("Bartek", [clubId]);
    await send(bartekId, "Hej!");
    const old = await t.db.conversation.findFirstOrThrow({
      where: pairOf(viewerId, bartekId),
    });
    const thirteenMonthsAgo = new Date();
    thirteenMonthsAgo.setUTCMonth(thirteenMonthsAgo.getUTCMonth() - 13);
    await t.db.conversation.update({
      where: { id: old.id },
      data: { lastActivityAt: thirteenMonthsAgo },
    });

    expect(await deleteInactiveConversations(t.db)).toBe(1);
    expect(await t.db.conversation.count()).toBe(1);
    expect(await t.db.message.count({ where: { conversationId: old.id } })).toBe(0);
  });
});
