import type { Invitation } from "../generated/prisma/client.js";

type Change = Pick<Invitation, "status" | "reason" | "inviterId" | "inviteeId" | "blockedById">;

// D-079: the party who did not make the last change sees it as „Nowe”.
export const notifiedPartyId = ({ status, reason, inviterId, inviteeId, blockedById }: Change) => {
  if (status === "PENDING") {
    return inviteeId;
  }
  if (status === "ACCEPTED") {
    return inviterId;
  }
  if (status === "CANCELLED" && (reason === "BY_INVITER" || reason === "SLOT_FILLED")) {
    return inviteeId;
  }
  if (status === "CANCELLED" && reason === "BY_INVITEE") {
    return inviterId;
  }
  if (status === "CANCELLED" && reason === "BLOCKED") {
    return blockedById === inviterId ? inviteeId : inviterId;
  }
  return null;
};

// D-046: only the player who blocked sees BLOCKED; for the other party the blocker cancelled.
export const visibleReason = (invitation: Change, viewerId: string) => {
  if (invitation.reason !== "BLOCKED" || invitation.blockedById === viewerId) {
    return invitation.reason;
  }
  return invitation.blockedById === invitation.inviterId ? "BY_INVITER" : "BY_INVITEE";
};
