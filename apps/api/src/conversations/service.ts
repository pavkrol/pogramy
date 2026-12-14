import type { SendMessageInput } from "@pogramy/validation";

import type { Db } from "../db.js";
import type { Conversation, Invitation, Message, Player } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";
import { MESSAGE_EMAIL_DELAY_MS, notify } from "../notifications/service.js";
import type { ViewerRelations } from "../players/relationships.js";
import { decodeCursor, type Entry, entryCursor, mergeNewestFirst } from "./entries.js";

// D-081, SR-API-04: protection against spam and pestering.
export const MAX_MESSAGES_BEFORE_REPLY = 10;
export const MAX_NEW_CONVERSATIONS_PER_DAY = 20;
export const MAX_MESSAGES_PER_MINUTE = 30;
export const MAX_MESSAGES_PER_HOUR = 300;
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const MAX_ENTRIES_AFTER = 100;

// What the API knows about the viewer's conversation with a player, also before the first message.
export interface ConversationView {
  row: Conversation | null;
  viewerId: string;
  otherId: string;
  lastMessage?: Message | null;
}

// D-081: the smaller id is always "low", so the database can keep one row per pair.
export const pairOf = (playerId: string, otherId: string) =>
  playerId < otherId
    ? { playerLowId: playerId, playerHighId: otherId }
    : { playerLowId: otherId, playerHighId: playerId };

export const lastReadOf = (row: Conversation, viewerId: string) =>
  row.playerLowId === viewerId ? row.lowLastReadAt : row.highLastReadAt;

const readBy = (row: Pick<Conversation, "playerLowId">, viewerId: string, at: Date) =>
  row.playerLowId === viewerId ? { lowLastReadAt: at } : { highLastReadAt: at };

const isActive = (player: Player) =>
  player.onboardedAt !== null && player.suspendedAt === null && player.deletedAt === null;

const pairInvitations = (viewerId: string, otherId: string) => ({
  OR: [
    { inviterId: viewerId, inviteeId: otherId },
    { inviterId: otherId, inviteeId: viewerId },
  ],
});

const blockBetween = (db: Db, viewerId: string, otherId: string) =>
  db.block.findFirst({
    where: {
      OR: [
        { blockerId: viewerId, blockedId: otherId },
        { blockerId: otherId, blockedId: viewerId },
      ],
    },
  });

export const findConversation = (db: Db, viewerId: string, otherId: string) =>
  db.conversation.findUnique({ where: { playerLowId_playerHighId: pairOf(viewerId, otherId) } });

// MSG-01, D-074, D-081: players of the viewer's clubs, friends, followed players, or an invitation between the two.
const canStart = async (db: Db, viewerId: string, relations: ViewerRelations, otherId: string) => {
  if (relations.friendIds.has(otherId) || relations.followedIds.has(otherId)) {
    return true;
  }
  const [sharedClub, invitation] = await Promise.all([
    db.playerClub.findFirst({
      where: { playerId: otherId, club: { players: { some: { playerId: viewerId } } } },
      select: { playerId: true },
    }),
    db.invitation.findFirst({ where: pairInvitations(viewerId, otherId), select: { id: true } }),
  ]);
  return sharedClub !== null || invitation !== null;
};

// SR-AUTHZ-07: the other party can always reply; nobody writes across a block or to a closed account.
export const canWriteTo = async (
  db: Db,
  viewerId: string,
  relations: ViewerRelations,
  other: Player,
  row: Conversation | null,
) => {
  if (other.id === viewerId || !isActive(other) || relations.blockedIds.includes(other.id)) {
    return false;
  }
  return row !== null || canStart(db, viewerId, relations, other.id);
};

const hasAcceptedGame = async (db: Db, viewerId: string, otherId: string) =>
  (await db.invitation.findFirst({
    where: { ...pairInvitations(viewerId, otherId), status: "ACCEPTED" },
    select: { id: true },
  })) !== null;

export const isWaitingForReply = async (
  db: Db,
  viewerId: string,
  relations: ViewerRelations,
  row: Conversation | null,
  otherId: string,
) => {
  if (!row || relations.friendIds.has(otherId)) {
    return false;
  }
  const [replies, sent] = await Promise.all([
    db.message.count({ where: { conversationId: row.id, authorId: otherId } }),
    db.message.count({ where: { conversationId: row.id, authorId: viewerId } }),
  ]);
  if (replies > 0 || sent < MAX_MESSAGES_BEFORE_REPLY) {
    return false;
  }
  return !(await hasAcceptedGame(db, viewerId, otherId));
};

// MSG-01, MSG-02: someone the viewer cannot write to and has no conversation with does not exist for them.
export const conversationWith = async (
  db: Db,
  viewerId: string,
  relations: ViewerRelations,
  otherId: string,
): Promise<ConversationView> => {
  const [other, row] = await Promise.all([
    db.player.findUnique({ where: { id: otherId } }),
    findConversation(db, viewerId, otherId),
  ]);
  if (!other || other.id === viewerId || other.isDemo !== relations.isDemo) {
    throw new DomainError("NOT_FOUND");
  }
  if (!row && !(await canWriteTo(db, viewerId, relations, other, null))) {
    throw new DomainError("NOT_FOUND");
  }
  return { row, viewerId, otherId };
};

// MSG-03: newest activity first, with the last message of each.
export const listConversations = async (db: Db, viewerId: string): Promise<ConversationView[]> => {
  const rows = await db.conversation.findMany({
    where: { OR: [{ playerLowId: viewerId }, { playerHighId: viewerId }] },
    orderBy: { lastActivityAt: "desc" },
  });
  const lastMessages = await db.message.findMany({
    where: { conversationId: { in: rows.map((row) => row.id) } },
    orderBy: [{ conversationId: "asc" }, { createdAt: "desc" }, { id: "desc" }],
    distinct: ["conversationId"],
  });
  return rows.map((row) => ({
    row,
    viewerId,
    otherId: row.playerLowId === viewerId ? row.playerHighId : row.playerLowId,
    lastMessage: lastMessages.find((message) => message.conversationId === row.id) ?? null,
  }));
};

export const lastMessageOf = async (db: Db, view: ConversationView) => {
  if (view.lastMessage !== undefined) {
    return view.lastMessage;
  }
  if (!view.row) {
    return null;
  }
  return db.message.findFirst({
    where: { conversationId: view.row.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
};

// Sending marks the conversation as read, so only the other player's last message can be unread.
export const hasUnread = async (db: Db, view: ConversationView) => {
  if (!view.row) {
    return false;
  }
  const last = await lastMessageOf(db, view);
  const lastRead = lastReadOf(view.row, view.viewerId);
  return (
    last !== null &&
    last.authorId !== view.viewerId &&
    (lastRead === null || last.createdAt > lastRead)
  );
};

export const hasUnreadMessages = async (db: Db, viewerId: string) => {
  const [result] = await db.$queryRaw<{ unread: boolean }[]>`
    SELECT EXISTS (
      SELECT 1 FROM conversations c
      JOIN LATERAL (
        SELECT author_id, created_at FROM messages m
        WHERE m.conversation_id = c.id
        ORDER BY m.created_at DESC, m.id DESC
        LIMIT 1
      ) last ON true
      WHERE last.author_id <> ${viewerId}::uuid
        AND ((c.player_low_id = ${viewerId}::uuid
              AND (c.low_last_read_at IS NULL OR last.created_at > c.low_last_read_at))
          OR (c.player_high_id = ${viewerId}::uuid
              AND (c.high_last_read_at IS NULL OR last.created_at > c.high_last_read_at)))
    ) AS unread`;
  return result?.unread ?? false;
};

export const markConversationRead = async (db: Db, viewerId: string, otherId: string) => {
  const row = await findConversation(db, viewerId, otherId);
  if (row) {
    await db.conversation.update({
      where: { id: row.id },
      data: readBy(row, viewerId, new Date()),
    });
  }
  return true;
};

const newConversationsToday = async (db: Db, viewerId: string, since: Date) => {
  const [result] = await db.$queryRaw<{ count: number }[]>`
    SELECT count(*)::int AS count FROM conversations c
    WHERE c.created_at > ${since}
      AND (c.player_low_id = ${viewerId}::uuid OR c.player_high_id = ${viewerId}::uuid)
      AND (SELECT m.author_id FROM messages m WHERE m.conversation_id = c.id
           ORDER BY m.created_at, m.id LIMIT 1) = ${viewerId}::uuid`;
  return result?.count ?? 0;
};

// MSG-02, D-081: the first message creates the conversation.
export const sendMessage = async (
  db: Db,
  viewerId: string,
  relations: ViewerRelations,
  input: SendMessageInput,
) => {
  const [other, row] = await Promise.all([
    db.player.findUnique({ where: { id: input.playerId } }),
    findConversation(db, viewerId, input.playerId),
  ]);
  if (!other || other.id === viewerId || !isActive(other) || other.isDemo !== relations.isDemo) {
    throw new DomainError("NOT_FOUND");
  }
  const block = await blockBetween(db, viewerId, other.id);
  // D-046: a blocked player sees NOT_FOUND, so the block is not revealed.
  if (block?.blockerId === other.id) {
    throw new DomainError("NOT_FOUND");
  }
  if (block) {
    throw new DomainError("BLOCKED");
  }
  if (!row && !(await canStart(db, viewerId, relations, other.id))) {
    throw new DomainError("NOT_FOUND");
  }

  const now = new Date();
  const [lastMinute, lastHour, started] = await Promise.all([
    db.message.count({
      where: { authorId: viewerId, createdAt: { gt: new Date(now.getTime() - MINUTE_MS) } },
    }),
    db.message.count({
      where: { authorId: viewerId, createdAt: { gt: new Date(now.getTime() - HOUR_MS) } },
    }),
    row ? 0 : newConversationsToday(db, viewerId, new Date(now.getTime() - DAY_MS)),
  ]);
  if (
    lastMinute >= MAX_MESSAGES_PER_MINUTE ||
    lastHour >= MAX_MESSAGES_PER_HOUR ||
    started >= MAX_NEW_CONVERSATIONS_PER_DAY
  ) {
    throw new DomainError("RATE_LIMITED");
  }
  if (await isWaitingForReply(db, viewerId, relations, row, other.id)) {
    throw new DomainError("WAITING_FOR_REPLY");
  }

  const pair = pairOf(viewerId, other.id);
  return db.$transaction(async (tx) => {
    const conversation = await tx.conversation.upsert({
      where: { playerLowId_playerHighId: pair },
      create: { ...pair, ...readBy(pair, viewerId, now), lastActivityAt: now, createdAt: now },
      update: { ...readBy(pair, viewerId, now), lastActivityAt: now },
    });
    // D-096: one email for each stretch of unread messages, sent only if still unread after the delay.
    await notify(
      tx,
      [
        {
          event: "NEW_MESSAGE",
          recipientId: other.id,
          actorId: viewerId,
          conversationId: conversation.id,
          round: String(lastReadOf(conversation, other.id)?.getTime() ?? 0),
          emailDueAt: new Date(now.getTime() + MESSAGE_EMAIL_DELAY_MS),
        },
      ],
      now,
    );
    return tx.message.create({
      data: {
        conversationId: conversation.id,
        authorId: viewerId,
        body: input.body,
        createdAt: now,
      },
    });
  });
};

const messagesQuery = (row: Conversation | null) =>
  row ? { conversationId: row.id } : { conversationId: { in: [] } };

// Messages and invitations of the pair, newest first, older than the cursor; returned oldest first.
export const entriesBefore = async (
  db: Db,
  view: ConversationView,
  before: string | null | undefined,
  first: number,
) => {
  const cursor = before ? decodeCursor(before) : null;
  const older = cursor
    ? {
        OR: [
          { createdAt: { lt: cursor.createdAt } },
          { createdAt: cursor.createdAt, id: { lt: cursor.id } },
        ],
      }
    : {};
  const take = first + 1;
  const order = [{ createdAt: "desc" as const }, { id: "desc" as const }];
  const [messages, invitations] = await Promise.all([
    db.message.findMany({ where: { ...messagesQuery(view.row), ...older }, orderBy: order, take }),
    db.invitation.findMany({
      where: { AND: [pairInvitations(view.viewerId, view.otherId), older] },
      orderBy: order,
      take,
    }),
  ]);
  const merged: Entry[] = mergeNewestFirst<Message | Invitation>(messages, invitations);
  const page = merged.slice(0, first);
  const oldest = page.at(-1);
  const newest = page.at(0);
  return {
    entries: [...page].reverse(),
    olderCursor: merged.length > first && oldest ? entryCursor(oldest) : null,
    newestCursor: newest ? entryCursor(newest) : (before ?? null),
  };
};

export const entriesAfter = async (db: Db, view: ConversationView, after: string) => {
  const cursor = decodeCursor(after);
  const newer = {
    OR: [
      { createdAt: { gt: cursor.createdAt } },
      { createdAt: cursor.createdAt, id: { gt: cursor.id } },
    ],
  };
  const order = [{ createdAt: "asc" as const }, { id: "asc" as const }];
  const [messages, invitations] = await Promise.all([
    db.message.findMany({
      where: { ...messagesQuery(view.row), ...newer },
      orderBy: order,
      take: MAX_ENTRIES_AFTER,
    }),
    db.invitation.findMany({
      where: { AND: [pairInvitations(view.viewerId, view.otherId), newer] },
      orderBy: order,
      take: MAX_ENTRIES_AFTER,
    }),
  ]);
  return mergeNewestFirst<Message | Invitation>(messages, invitations)
    .reverse()
    .slice(0, MAX_ENTRIES_AFTER);
};

// D-081: a conversation without a new message for 12 months goes with its messages.
export const deleteInactiveConversations = async (db: Db, now = new Date()) => {
  const yearAgo = new Date(now);
  yearAgo.setUTCFullYear(yearAgo.getUTCFullYear() - 1);
  return (await db.conversation.deleteMany({ where: { lastActivityAt: { lt: yearAgo } } })).count;
};
