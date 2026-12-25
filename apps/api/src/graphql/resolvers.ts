import {
  actionSortSchema,
  adminListSchema,
  availablePlayersSchema,
  cancelInvitationSchema,
  clubIdsSchema,
  clubPlayersSchema,
  clubSchema,
  clubSortSchema,
  completeOnboardingSchema,
  deleteAccountSchema,
  disputeNoShowSchema,
  freeTogetherSchema,
  invitationsFilterSchema,
  playerSortSchema,
  rateInviteeSchema,
  rateInviterSchema,
  rejectContentSchema,
  reportDecisionSchema,
  reportPlayerSchema,
  reportSortSchema,
  saveOneOffWindowSchema,
  saveRecurringWindowsSchema,
  sendInvitationSchema,
  sendMessageSchema,
  suspendPlayerSchema,
  updateProfileSchema,
  windowIdsSchema,
} from "@pogramy/validation";
import { z } from "zod";

import { createClub, listClubs, setClubActive, updateClub } from "../admin/clubs.js";
import { suspensionEmail } from "../admin/emails.js";
import { adminOnly } from "../admin/guard.js";
import { detailsOf, listActions } from "../admin/log.js";
import {
  deletePlayer,
  grantAdmin,
  listAdmins,
  listPlayers,
  restorePlayer,
  revokeAdmin,
  statusOf,
  suspendPlayer,
} from "../admin/players.js";
import {
  decideReport,
  getReport,
  listReports,
  reportConversation,
  snapshotLength,
} from "../admin/reports.js";
import {
  deleteOneOffWindow,
  deleteRecurringWindows,
  loadAvailability,
  saveOneOffWindow,
  saveRecurringWindows,
  setMyClubs,
} from "../availability/service.js";
import { activeClubs } from "../clubs/service.js";
import { isInvitationEntry } from "../conversations/entries.js";
import {
  canWriteTo,
  conversationWith,
  entriesAfter,
  entriesBefore,
  findConversation,
  hasUnread,
  hasUnreadMessages,
  isWaitingForReply,
  lastMessageOf,
  listConversations,
  markConversationRead,
  sendMessage,
} from "../conversations/service.js";
import { listDemoVisitEvents, listDemoVisits } from "../demo/events.js";
import { notifiedPartyId, visibleReason } from "../invitations/notified-party.js";
import {
  acceptInvitation,
  cancelInvitation,
  completeTeam,
  declineInvitation,
  hasNewInvitations,
  hasScheduleUpdates,
  listInvitations,
  markInvitationsSeen,
  sendInvitation,
} from "../invitations/service.js";
import { listContent } from "../moderation/content.js";
import {
  approveDescription,
  canRequestReview,
  descriptionReviewOf,
  descriptionsToReviewCount,
  rejectDescription,
  requestDescriptionReview,
} from "../moderation/descriptions.js";
import {
  approvePhoto,
  canRequestPhotoReview,
  photosToReviewCount,
  rejectPhoto,
  requestPhotoReview,
} from "../moderation/photos.js";
import {
  hasUnreadNotifications,
  listNotifications,
  markNotificationsRead,
  notificationSettings,
  setNotificationEnabled,
} from "../notifications/service.js";
import { photoOf, photoReviewOf, removePhotoFiles, removeProfilePhoto } from "../photos/service.js";
import { deleteAccount, updateProfile } from "../players/account.js";
import { accountDeletedEmail } from "../players/emails.js";
import { completeOnboarding } from "../players/onboarding.js";
import { playerProfile } from "../players/profile.js";
import {
  closeAbsence,
  disputeNoShow,
  listAbsences,
  recentNoShowDisputes,
  setNoShowDisputesBlocked,
} from "../ratings/disputes.js";
import { pendingRatings, rateInvitee, rateInviter } from "../ratings/service.js";
import {
  acceptReferralAsFriend,
  referralCreator,
  referralLinkOf,
  referralUrl,
  regenerateReferralLink,
} from "../referrals/service.js";
import {
  cancelFriendRequest,
  follow,
  followersOf,
  followingOf,
  friendRequestsOf,
  friendsOf,
  hasFriendRequests,
  removeFriend,
  respondToFriendRequest,
  sendFriendRequest,
  unfollow,
} from "../relationships/service.js";
import { blockPlayer, reportPlayer, unblockPlayer } from "../safety/service.js";
import { availablePlayers, clubPlayers, freeTogether } from "../search/service.js";
import { viewerIdOf } from "./context.js";
import { DomainError, parseInput } from "./errors.js";
import type { Resolvers } from "./generated/resolvers-types.js";
import { DateScalar, DateTimeScalar, LocalTimeScalar } from "./scalars.js";

const idArgs = z.object({ id: z.uuid() });
const contentFilterArgs = z.object({
  filter: z.enum(["TO_REVIEW", "REJECTED_BY_MODEL", "APPROVED_BY_MODEL"]),
});

// A null sort argument means the default order.
const sortOf = ({
  sortBy,
  sortDirection,
}: {
  sortBy?: string | null;
  sortDirection?: string | null;
}) => ({
  sortBy: sortBy ?? undefined,
  sortDirection: sortDirection ?? undefined,
});
const playerIdArgs = z.object({ playerId: z.uuid() });
const tokenArgs = z.object({ token: z.string().min(1).max(64) });
const attendanceCheckArgs = z.object({ attendanceCheckId: z.uuid() });

// A foreign key always points at an existing row; null would mean a broken database.
const requireLoaded = <T>(row: T | null): T => {
  if (row === null) {
    throw new Error("Missing related row");
  }
  return row;
};

export const resolvers: Resolvers = {
  DateTime: DateTimeScalar,
  Date: DateScalar,
  LocalTime: LocalTimeScalar,

  Query: {
    me: (_parent, _args, context) =>
      context.db.player.findUniqueOrThrow({ where: { id: viewerIdOf(context) } }),
    clubs: (_parent, { city }, { db }) => activeClubs(db, city),
    referral: async (_parent, args, { db }) => {
      const creator = await referralCreator(db, parseInput(tokenArgs, args).token);
      return { valid: creator !== null, creator };
    },
    availablePlayers: async (_parent, { input }, context) =>
      availablePlayers(
        context.db,
        viewerIdOf(context),
        await context.loaders.relationsOfViewer(),
        parseInput(availablePlayersSchema, input),
      ),
    player: async (_parent, { id }, context) =>
      playerProfile(
        context.db,
        viewerIdOf(context),
        await context.loaders.relationsOfViewer(),
        parseInput(z.object({ id: z.uuid() }), { id }).id,
      ),
    invitations: (_parent, args, context) =>
      listInvitations(context.db, viewerIdOf(context), parseInput(invitationsFilterSchema, args)),
    conversations: (_parent, _args, context) => listConversations(context.db, viewerIdOf(context)),
    conversation: async (_parent, args, context) =>
      conversationWith(
        context.db,
        viewerIdOf(context),
        await context.loaders.relationsOfViewer(),
        parseInput(z.object({ playerId: z.uuid() }), args).playerId,
      ),
    freeTogether: async (_parent, args, context) =>
      freeTogether(
        context.db,
        viewerIdOf(context),
        await context.loaders.relationsOfViewer(),
        parseInput(freeTogetherSchema, args),
      ),
    adminReports: adminOnly((_adminId, args, { db }) =>
      listReports(db, {
        ...parseInput(adminListSchema, args),
        ...parseInput(reportSortSchema, sortOf(args)),
        status: args.status,
      }),
    ),
    adminReport: adminOnly((_adminId, args, { db }) => getReport(db, parseInput(idArgs, args).id)),
    reportConversation: adminOnly((adminId, args, { db }) =>
      reportConversation(db, adminId, parseInput(idArgs, args).id),
    ),
    adminPlayers: adminOnly((_adminId, args, { db }) =>
      listPlayers(db, {
        ...parseInput(adminListSchema, args),
        ...parseInput(playerSortSchema, sortOf(args)),
        status: args.status,
      }),
    ),
    adminClubs: adminOnly((_adminId, args, { db }) =>
      listClubs(db, {
        ...parseInput(adminListSchema, args),
        ...parseInput(clubSortSchema, sortOf(args)),
      }),
    ),
    admins: adminOnly((_adminId, _args, { db }) => listAdmins(db)),
    adminContent: adminOnly((_adminId, { filter, ...args }, { db }) =>
      listContent(
        db,
        parseInput(contentFilterArgs, { filter }).filter,
        parseInput(adminListSchema, args),
      ),
    ),
    adminActions: adminOnly((_adminId, args, { db }) =>
      listActions(db, {
        ...parseInput(adminListSchema, args),
        ...parseInput(actionSortSchema, sortOf(args)),
      }),
    ),
    adminDemoVisits: adminOnly((_adminId, args, { db }) =>
      listDemoVisits(db, parseInput(adminListSchema, args)),
    ),
    adminDemoVisit: adminOnly((_adminId, args, { db }) =>
      listDemoVisitEvents(db, parseInput(z.object({ id: z.uuid() }), args).id),
    ),
    pendingRatings: (_parent, _args, context) => pendingRatings(context.db, viewerIdOf(context)),
    notifications: (_parent, _args, context) => listNotifications(context.db, viewerIdOf(context)),
    absences: (_parent, _args, context) => listAbsences(context.db, viewerIdOf(context)),
    clubPlayers: async (_parent, { input }, context) =>
      clubPlayers(
        context.db,
        viewerIdOf(context),
        await context.loaders.relationsOfViewer(),
        parseInput(clubPlayersSchema, input),
      ),
  },

  Mutation: {
    completeOnboarding: (_parent, { input }, context) =>
      completeOnboarding(
        context.db,
        viewerIdOf(context),
        parseInput(completeOnboardingSchema, input),
      ),
    updateProfile: (_parent, { input }, context) =>
      updateProfile(context.db, viewerIdOf(context), parseInput(updateProfileSchema, input)),
    deleteAccount: async (_parent, args, context) => {
      const { displayName } = parseInput(deleteAccountSchema, args);
      const { email: address, photoKeys } = await deleteAccount(
        context.db,
        viewerIdOf(context),
        displayName,
      );
      await removePhotoFiles(context.db, context.storage, photoKeys);
      // The account is gone either way; a failed email only loses the confirmation.
      await context.email
        .send(accountDeletedEmail(address, false))
        .catch((error: unknown) => context.log.error(error, "account deletion email failed"));
      return true;
    },
    markNotificationsRead: (_parent, args, context) =>
      markNotificationsRead(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ ids: z.array(z.uuid()).max(100).nullish() }), args).ids,
      ),
    setNotificationEnabled: (_parent, { type, enabled }, context) =>
      setNotificationEnabled(context.db, viewerIdOf(context), type, enabled),
    setMyClubs: (_parent, args, context) =>
      setMyClubs(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ clubIds: clubIdsSchema }), args).clubIds,
      ),
    saveRecurringWindows: (_parent, { input }, context) =>
      saveRecurringWindows(
        context.db,
        viewerIdOf(context),
        parseInput(saveRecurringWindowsSchema, input),
      ),
    deleteRecurringWindows: (_parent, args, context) =>
      deleteRecurringWindows(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ ids: windowIdsSchema }), args).ids,
      ),
    saveOneOffWindow: (_parent, { input }, context) =>
      saveOneOffWindow(context.db, viewerIdOf(context), parseInput(saveOneOffWindowSchema, input)),
    sendInvitation: (_parent, { input }, context) =>
      sendInvitation(context.db, viewerIdOf(context), parseInput(sendInvitationSchema, input)),
    acceptInvitation: (_parent, args, context) =>
      acceptInvitation(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ id: z.uuid() }), args).id,
      ),
    declineInvitation: (_parent, args, context) =>
      declineInvitation(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ id: z.uuid() }), args).id,
      ),
    markInvitationsSeen: (_parent, args, context) =>
      markInvitationsSeen(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ ids: z.array(z.uuid()).max(100) }), args).ids,
      ),
    cancelInvitation: (_parent, args, context) =>
      cancelInvitation(context.db, viewerIdOf(context), parseInput(cancelInvitationSchema, args)),
    completeTeam: (_parent, args, context) =>
      completeTeam(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ acceptedInvitationId: z.uuid() }), args).acceptedInvitationId,
      ),
    sendMessage: async (_parent, args, context) =>
      sendMessage(
        context.db,
        viewerIdOf(context),
        await context.loaders.relationsOfViewer(),
        parseInput(sendMessageSchema, args),
      ),
    markConversationRead: (_parent, args, context) =>
      markConversationRead(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ playerId: z.uuid() }), args).playerId,
      ),
    block: (_parent, args, context) =>
      blockPlayer(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ playerId: z.uuid() }), args).playerId,
      ),
    unblock: (_parent, args, context) =>
      unblockPlayer(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ playerId: z.uuid() }), args).playerId,
      ),
    reportPlayer: (_parent, { input }, context) =>
      reportPlayer(context.db, viewerIdOf(context), parseInput(reportPlayerSchema, input)),
    approvePhoto: adminOnly((adminId, args, { db, storage }) =>
      approvePhoto(db, storage, adminId, parseInput(idArgs, args).id),
    ),
    rejectPhoto: adminOnly((adminId, { id, ...input }, { db, storage }) =>
      rejectPhoto(
        db,
        storage,
        adminId,
        parseInput(idArgs, { id }).id,
        parseInput(rejectContentSchema, input),
      ),
    ),
    approveDescription: adminOnly((adminId, args, { db }) =>
      approveDescription(db, adminId, parseInput(idArgs, args).id),
    ),
    rejectDescription: adminOnly((adminId, { id, ...input }, { db }) =>
      rejectDescription(
        db,
        adminId,
        parseInput(idArgs, { id }).id,
        parseInput(rejectContentSchema, input),
      ),
    ),
    requestDescriptionReview: (_parent, _args, context) =>
      requestDescriptionReview(context.db, viewerIdOf(context)),
    requestPhotoReview: (_parent, _args, context) =>
      requestPhotoReview(context.db, viewerIdOf(context)),
    removeProfilePhoto: async (_parent, _args, context) => {
      const viewerId = viewerIdOf(context);
      // D-113
      if (context.isDemo) {
        throw new DomainError("FORBIDDEN");
      }
      await removeProfilePhoto(context.db, context.storage, viewerId);
      return context.db.player.findUniqueOrThrow({ where: { id: viewerId } });
    },
    confirmReport: adminOnly((adminId, args, { db }) =>
      decideReport(
        db,
        adminId,
        parseInput(idArgs, args).id,
        "CONFIRMED",
        parseInput(reportDecisionSchema, args.input),
      ),
    ),
    rejectReport: adminOnly((adminId, args, { db }) =>
      decideReport(
        db,
        adminId,
        parseInput(idArgs, args).id,
        "REJECTED",
        parseInput(reportDecisionSchema, args.input),
      ),
    ),
    suspendPlayer: adminOnly(async (adminId, args, { db, email, log }) => {
      const input = parseInput(suspendPlayerSchema, args.input);
      const player = await suspendPlayer(db, adminId, parseInput(idArgs, args).id, input);
      // The suspension stands even if the email fails; the admin can still reach the player.
      await email
        .send(suspensionEmail(player.email, input.reason, input.details))
        .catch((error: unknown) => log.error(error, "suspension email failed"));
      return player;
    }),
    deletePlayer: adminOnly(async (adminId, args, { db, email, log, storage }) => {
      const { displayName } = parseInput(deleteAccountSchema, args);
      const { email: address, photoKeys } = await deletePlayer(
        db,
        adminId,
        parseInput(idArgs, args).id,
        displayName,
      );
      await removePhotoFiles(db, storage, photoKeys);
      await email
        .send(accountDeletedEmail(address, true))
        .catch((error: unknown) => log.error(error, "account deletion email failed"));
      return true;
    }),
    restorePlayer: adminOnly((adminId, args, { db }) =>
      restorePlayer(db, adminId, parseInput(idArgs, args).id),
    ),
    grantAdmin: adminOnly((adminId, args, { db }) =>
      grantAdmin(db, adminId, parseInput(playerIdArgs, args).playerId),
    ),
    revokeAdmin: adminOnly((adminId, args, { db }) =>
      revokeAdmin(db, adminId, parseInput(playerIdArgs, args).playerId),
    ),
    createClub: adminOnly((adminId, args, { db }) =>
      createClub(db, adminId, parseInput(clubSchema, args.input)),
    ),
    updateClub: adminOnly((adminId, args, { db }) =>
      updateClub(db, adminId, parseInput(idArgs, args).id, parseInput(clubSchema, args.input)),
    ),
    setClubActive: adminOnly((adminId, args, { db }) =>
      setClubActive(db, adminId, parseInput(idArgs, args).id, args.active),
    ),
    rateInvitee: (_parent, args, context) =>
      rateInvitee(context.db, viewerIdOf(context), parseInput(rateInviteeSchema, args)),
    disputeNoShow: (_parent, args, context) =>
      disputeNoShow(context.db, viewerIdOf(context), parseInput(disputeNoShowSchema, args)),
    setLocale: (_parent, args, context) =>
      context.db.player.update({
        where: { id: viewerIdOf(context) },
        data: { locale: parseInput(z.object({ locale: z.enum(["PL", "EN"]) }), args).locale },
      }),
    regenerateReferralLink: (_parent, _args, context) =>
      regenerateReferralLink(context.db, viewerIdOf(context)),
    acceptReferralAsFriend: (_parent, args, context) =>
      acceptReferralAsFriend(context.db, viewerIdOf(context), parseInput(tokenArgs, args).token),
    sendFriendRequest: (_parent, args, context) =>
      sendFriendRequest(context.db, viewerIdOf(context), parseInput(playerIdArgs, args).playerId),
    respondToFriendRequest: (_parent, args, context) => {
      const { id, accept } = parseInput(z.object({ id: z.uuid(), accept: z.boolean() }), args);
      return respondToFriendRequest(context.db, viewerIdOf(context), id, accept);
    },
    cancelFriendRequest: (_parent, args, context) =>
      cancelFriendRequest(context.db, viewerIdOf(context), parseInput(idArgs, args).id),
    removeFriend: (_parent, args, context) =>
      removeFriend(context.db, viewerIdOf(context), parseInput(playerIdArgs, args).playerId),
    follow: (_parent, args, context) =>
      follow(context.db, viewerIdOf(context), parseInput(playerIdArgs, args).playerId),
    unfollow: (_parent, args, context) =>
      unfollow(context.db, viewerIdOf(context), parseInput(playerIdArgs, args).playerId),
    closeAbsence: (_parent, args, context) =>
      closeAbsence(
        context.db,
        viewerIdOf(context),
        parseInput(attendanceCheckArgs, args).attendanceCheckId,
      ),
    blockNoShowDisputes: adminOnly((adminId, args, { db }) =>
      setNoShowDisputesBlocked(db, adminId, parseInput(playerIdArgs, args).playerId, true),
    ),
    unblockNoShowDisputes: adminOnly((adminId, args, { db }) =>
      setNoShowDisputesBlocked(db, adminId, parseInput(playerIdArgs, args).playerId, false),
    ),
    rateInviter: (_parent, args, context) =>
      rateInviter(context.db, viewerIdOf(context), parseInput(rateInviterSchema, args)),
    deleteOneOffWindow: (_parent, args, context) =>
      deleteOneOffWindow(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ id: z.uuid() }), args).id,
      ),
  },

  Me: {
    photoReview: (me, _args, { db }) => photoReviewOf(db, me.id),
    descriptionReview: (me, _args, { db }) => descriptionReviewOf(db, me.id),
    onboardingCompleted: (me) => me.onboardedAt !== null,
    profile: (me) => me,
    availability: (me, _args, { db }) => loadAvailability(db, me.id),
    hasNewInvitations: (me, _args, { db }) => hasNewInvitations(db, me.id),
    hasScheduleUpdates: (me, _args, { db }) => hasScheduleUpdates(db, me.id),
    hasUnreadMessages: (me, _args, { db }) => hasUnreadMessages(db, me.id),
    hasUnreadNotifications: (me, _args, { db }) => hasUnreadNotifications(db, me.id),
    hasFriendRequests: (me, _args, { db }) => hasFriendRequests(db, me.id),
    referralLink: (me, _args, { db }) => referralLinkOf(db, me.id),
    friendRequests: (me, _args, { db }) => friendRequestsOf(db, me.id),
    friends: (me, _args, { db }) => friendsOf(db, me.id),
    following: (me, _args, { db }) => followingOf(db, me.id),
    followers: (me, _args, { db }) => followersOf(db, me.id),
    notificationSettings: (me) => notificationSettings(me.disabledNotificationTypes),
    adminAlerts: async (me, _args, { db }) =>
      me.role === "ADMIN"
        ? {
            openReports: await db.report.count({
              where: { status: "OPEN", reporter: { isDemo: false } },
            }),
            pendingClubSuggestions: await db.clubSuggestion.count({ where: { status: "PENDING" } }),
            pendingPhotos: await photosToReviewCount(db),
            descriptionsToReview: await descriptionsToReviewCount(db),
          }
        : null,
  },

  Referral: {
    url: (referral, _args, { webUrl }) => referralUrl(webUrl, referral.token),
  },

  FriendRequest: {
    sender: async (request, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(request.senderId)),
    receiver: async (request, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(request.receiverId)),
  },

  Notification: {
    player: (notification, _args, { loaders }) =>
      notification.actorId ? loaders.player.load(notification.actorId) : null,
    invitation: (notification, _args, { db }) =>
      notification.invitationId
        ? db.invitation.findUnique({ where: { id: notification.invitationId } })
        : null,
    reportedAt: async (notification, _args, { db }) =>
      notification.reportId
        ? ((
            await db.report.findUnique({
              where: { id: notification.reportId },
              select: { createdAt: true },
            })
          )?.createdAt ?? null)
        : null,
    isRead: (notification) => notification.readAt !== null,
  },

  Report: {
    reporter: async (report, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(report.reporterId)),
    reported: async (report, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(report.reportedId)),
    resolvedBy: async (report, _args, { loaders }) =>
      report.resolvedById ? loaders.player.load(report.resolvedById) : null,
    conversationMessageCount: (report) => snapshotLength(report),
    attendanceCheck: (report, _args, { db }) =>
      report.attendanceCheckId
        ? db.attendanceCheck.findUnique({ where: { id: report.attendanceCheckId } })
        : null,
  },

  ReportMessage: {
    author: async (message, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(message.authorId)),
  },

  AdminPlayer: {
    email: (player) => (player.deletedAt ? null : player.email),
    status: (player) => statusOf(player),
    clubs: (player, _args, { loaders }) => loaders.clubs.load(player.id),
    reportsAgainst: (player, _args, { db }) =>
      db.report.findMany({ where: { reportedId: player.id }, orderBy: { createdAt: "desc" } }),
    suspensionCount: (player, _args, { db }) =>
      db.adminAction.count({ where: { action: "PLAYER_SUSPENDED", targetPlayerId: player.id } }),
    attendance: (player, _args, { loaders }) => loaders.attendance.load(player.id),
    areNoShowDisputesBlocked: (player) => player.noShowDisputesBlockedAt !== null,
    recentNoShowDisputes: (player, _args, { db }) => recentNoShowDisputes(db, player.id),
    noShowDisputes: (player, _args, { db }) =>
      db.report.findMany({
        where: { reporterId: player.id, type: "NO_SHOW_DISPUTE" },
        orderBy: { createdAt: "desc" },
      }),
  },

  Admin: {
    grantedBy: (view, _args, { loaders }) =>
      view.grantedById ? loaders.player.load(view.grantedById) : null,
  },

  AdminClub: {
    playerCount: (club, _args, { db }) => db.playerClub.count({ where: { clubId: club.id } }),
  },

  DescriptionReview: {
    canRequestReview: (description) => canRequestReview(description),
  },

  PhotoReview: {
    photo: (review, _args, { storage }) => (review.key ? photoOf(storage, review.key) : null),
    canRequestReview: (photo) => canRequestPhotoReview(photo),
  },

  AdminContent: {
    photo: (content, _args, { storage }) =>
      content.photoKey ? photoOf(storage, content.photoKey) : null,
  },

  AdminAction: {
    admin: async (action, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(action.adminId)),
    targetPlayer: (action, _args, { loaders }) =>
      action.targetPlayerId ? loaders.player.load(action.targetPlayerId) : null,
    targetReport: (action, _args, { db }) =>
      action.targetReportId ? db.report.findUnique({ where: { id: action.targetReportId } }) : null,
    targetClub: (action, _args, { loaders }) =>
      action.targetClubId ? loaders.club.load(action.targetClubId) : null,
    reason: (action) => {
      const { reason } = detailsOf(action.details);
      return reason === "HARASSMENT" ||
        reason === "SPAM" ||
        reason === "FAKE_ACCOUNT" ||
        reason === "OTHER"
        ? reason
        : null;
    },
    note: (action) => detailsOf(action.details).note ?? null,
    changedFields: (action) => detailsOf(action.details).changedFields ?? [],
  },

  RecurringWindow: {
    start: (window) => window.startMinute,
    end: (window) => window.endMinute,
  },

  OneOffWindow: {
    date: (window) => window.date.toISOString().slice(0, 10),
    start: (window) => window.startMinute,
    end: (window) => window.endMinute,
  },

  Invitation: {
    inviter: async (invitation, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(invitation.inviterId)),
    invitee: async (invitation, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(invitation.inviteeId)),
    club: async (invitation, _args, { loaders }) =>
      requireLoaded(await loaders.club.load(invitation.clubId)),
    reason: (invitation, _args, context) => visibleReason(invitation, viewerIdOf(context)),
    myRating: (invitation, _args, { loaders }) => loaders.myRating.load(invitation.id),
    isNew: (invitation, _args, context) =>
      notifiedPartyId(invitation) === viewerIdOf(context) && invitation.seenAt === null,
  },

  Absence: {
    invitation: async (absence, _args, { loaders }) =>
      requireLoaded(await loaders.invitation.load(absence.invitationId)),
  },

  AttendanceCheck: {
    invitation: async (check, _args, { loaders }) =>
      requireLoaded(await loaders.invitation.load(check.invitationId)),
    ratedPlayer: async (check, _args, { loaders }) => {
      const invitation = requireLoaded(await loaders.invitation.load(check.invitationId));
      return requireLoaded(
        await loaders.player.load(
          check.kind === "INVITER_RATES_INVITEE" ? invitation.inviteeId : invitation.inviterId,
        ),
      );
    },
  },

  Conversation: {
    id: (view) => view.row?.id ?? null,
    otherPlayer: async (view, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(view.otherId)),
    lastMessage: (view, _args, { db }) => lastMessageOf(db, view),
    lastActivityAt: (view) => view.row?.lastActivityAt ?? null,
    hasUnread: (view, _args, { db }) => hasUnread(db, view),
    canWrite: async (view, _args, { db, loaders }) =>
      canWriteTo(
        db,
        view.viewerId,
        await loaders.relationsOfViewer(),
        requireLoaded(await loaders.player.load(view.otherId)),
        view.row,
      ),
    isWaitingForReply: async (view, _args, { db, loaders }) =>
      isWaitingForReply(
        db,
        view.viewerId,
        await loaders.relationsOfViewer(),
        view.row,
        view.otherId,
      ),
    entries: (view, args, { db }) =>
      entriesBefore(
        db,
        view,
        args.before,
        parseInput(z.object({ first: z.number().int().min(1).max(50) }), { first: args.first })
          .first,
      ),
    entriesAfter: (view, args, { db }) => entriesAfter(db, view, args.after),
  },

  ConversationEntry: {
    __resolveType: (entry) => (isInvitationEntry(entry) ? "Invitation" : "Message"),
  },

  Message: {
    author: async (message, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(message.authorId)),
  },

  Player: {
    photo: async (player, _args, { loaders, storage }) => {
      const key = await loaders.photo.load(player.id);
      return key ? photoOf(storage, key) : null;
    },
    playingSince: (player) => player.playingSince?.toISOString().slice(0, 10) ?? null,
    clubs: (player, _args, { loaders }) => loaders.clubs.load(player.id),
    attendance: (player, _args, { loaders }) => loaders.attendance.load(player.id),
    levelAssessment: (player, _args, { loaders }) => loaders.levelAssessment.load(player.id),
    relationship: (player, _args, { loaders }) => loaders.relationship.load(player.id),
    followedByMe: (player, _args, { loaders }) => loaders.followedByMe.load(player.id),
    recurringWindows: (player, _args, { loaders }) => loaders.recurringWindows.load(player.id),
    canMessage: async (player, _args, context) => {
      const viewerId = viewerIdOf(context);
      return canWriteTo(
        context.db,
        viewerId,
        await context.loaders.relationsOfViewer(),
        player,
        await findConversation(context.db, viewerId, player.id),
      );
    },
    isDeleted: (player) => player.deletedAt !== null,
    isUnavailable: (player) => player.deletedAt !== null || player.suspendedAt !== null,
    isBlockedByMe: async (player, _args, { loaders }) =>
      (await loaders.relationsOfViewer()).blockedByMeIds.has(player.id),
  },
};
