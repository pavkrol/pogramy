import { useQuery } from "@tanstack/react-query";

import { invitationsQuery } from "@/api/invitations/queries";
import { AppShell } from "@/shared/components/app-shell";
import { InvitationCard } from "@/shared/components/invitation-card";
import { useNewInvitations } from "@/shared/hooks/use-new-invitations";
import { Tabs } from "@/shared/ui/tabs";

export type InvitationsTab = "received" | "sent";

const TABS = [
  ["received", "Otrzymane"],
  ["sent", "Wysłane"],
] as const;

const EMPTY: Record<InvitationsTab, string> = {
  received: "Nie masz zaproszeń czekających na odpowiedź.",
  sent: "Żadne wysłane zaproszenie nie czeka na odpowiedź.",
};

const EmptyState = ({ tab }: { tab: InvitationsTab }) => (
  <div className="flex flex-col gap-1 rounded-lg border-2 border-dashed border-border p-6 text-center">
    <strong className="text-title-3">Brak</strong>
    <p className="text-body text-muted-foreground">{EMPTY[tab]}</p>
  </div>
);

interface InvitationsPageProps {
  viewerId: string;
  tab: InvitationsTab;
  onTabChange: (tab: InvitationsTab) => void;
}

// GAME-04, D-078: pending invitations only; past and closed ones need no action.
export const InvitationsPage = ({ viewerId, tab, onTabChange }: InvitationsPageProps) => {
  const received = useQuery(invitationsQuery({ box: "RECEIVED", status: ["PENDING"] }));
  const sent = useQuery(invitationsQuery({ box: "SENT", status: ["PENDING"] }));
  const newIds = useNewInvitations(tab === "received" ? received.data : undefined);
  const shown = tab === "received" ? received : sent;

  return (
    <AppShell active="invitations">
      <main className="flex w-full flex-col gap-5 lg:max-w-150">
        <h1 className="pr-14 text-title-1 lg:pr-0">Zaproszenia</h1>
        <Tabs label="Zaproszenia" options={TABS} value={tab} onValueChange={onTabChange} />
        <section role="tabpanel" aria-label={tab === "received" ? "Otrzymane" : "Wysłane"}>
          {shown.data?.length === 0 && <EmptyState tab={tab} />}
          {shown.data && shown.data.length > 0 && (
            <ul className="flex flex-col gap-2.5">
              {shown.data.map((invitation) => (
                <li key={invitation.id}>
                  <InvitationCard
                    invitation={invitation}
                    viewerId={viewerId}
                    hasDate
                    isNew={newIds.has(invitation.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </AppShell>
  );
};
