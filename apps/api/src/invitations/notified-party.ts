import type { Invitation } from "../generated/prisma/client.js";

type Change = Pick<Invitation, "status" | "reason" | "inviterId" | "inviteeId">;

// D-079: the party who did not make the last change sees it as „Nowe”.
export const notifiedPartyId = ({ status, reason, inviterId, inviteeId }: Change) => {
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
  return null;
};
