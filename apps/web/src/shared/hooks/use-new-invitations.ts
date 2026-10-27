import { useEffect, useRef, useState } from "react";

import { useMarkInvitationsSeen } from "@/api/invitations/mutations";
import type { Invitation } from "@/api/invitations/queries";

// D-078: shown invitations are marked as seen at once but keep „Nowe” for the rest of the visit.
export const useNewInvitations = (invitations: Invitation[] | undefined) => {
  const [newIds, setNewIds] = useState<ReadonlySet<string>>(new Set());
  const reported = useRef(new Set<string>());
  const markSeen = useMarkInvitationsSeen();
  const { mutate } = markSeen;

  useEffect(() => {
    const unseen = (invitations ?? [])
      .filter((invitation) => invitation.isNew && !reported.current.has(invitation.id))
      .map((invitation) => invitation.id);
    if (unseen.length === 0) {
      return;
    }
    for (const id of unseen) {
      reported.current.add(id);
    }
    setNewIds((current) => new Set([...current, ...unseen]));
    mutate(unseen);
  }, [invitations, mutate]);

  return newIds;
};
