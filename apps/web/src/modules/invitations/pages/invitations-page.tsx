import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";

import { invitationsQuery } from "@/api/invitations/queries";
import { AppShell } from "@/shared/components/app-shell";
import { EmptyState } from "@/shared/components/empty-state";
import { InvitationCard } from "@/shared/components/invitation-card";
import { useNewInvitations } from "@/shared/hooks/use-new-invitations";
import { ErrorState } from "@/shared/ui/error-state";
import { Skeleton } from "@/shared/ui/skeleton";
import { Tabs } from "@/shared/ui/tabs";

export type InvitationsTab = "received" | "sent";

const tabs = () =>
  [
    ["received", t`Otrzymane`],
    ["sent", t`Wysłane`],
  ] as const;

const EMPTY: Record<InvitationsTab, string> = {
  get received() {
    return t`Nie masz zaproszeń czekających na odpowiedź.`;
  },
  get sent() {
    return t`Żadne wysłane zaproszenie nie czeka na odpowiedź.`;
  },
};

const EmptyInvitations = ({ tab }: { tab: InvitationsTab }) => (
  <EmptyState illustration="noInvitations" title={t`Brak`}>
    {EMPTY[tab]}
  </EmptyState>
);

const SKELETON_CARDS = 3;

const CardSkeleton = () => (
  <div className="flex flex-col gap-3 rounded-lg bg-card p-4 shadow-card">
    <div className="flex items-center gap-3">
      <Skeleton className="size-11" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-3.5 w-2/5" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </div>
    <Skeleton className="h-3 w-1/3" />
    <div className="flex gap-2">
      <Skeleton className="h-control-md flex-1" />
      <Skeleton className="h-control-md flex-1" />
    </div>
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
        <h1 className="text-title-1">
          <Trans>Zaproszenia</Trans>
        </h1>
        <Tabs label={t`Zaproszenia`} options={tabs()} value={tab} onValueChange={onTabChange} />
        <section role="tabpanel" aria-label={tab === "received" ? t`Otrzymane` : t`Wysłane`}>
          {shown.isPending && (
            <div role="status" aria-label={t`Wczytywanie`} className="flex flex-col gap-2.5">
              {Array.from({ length: SKELETON_CARDS }, (_, index) => (
                <CardSkeleton key={index} />
              ))}
            </div>
          )}
          {shown.isError && shown.data === undefined && (
            <ErrorState
              message={t`Nie udało się wczytać zaproszeń.`}
              isRetrying={shown.isFetching}
              onRetry={() => void shown.refetch()}
              className="rounded-lg bg-card px-6 py-7 shadow-card"
            />
          )}
          {shown.data?.length === 0 && <EmptyInvitations tab={tab} />}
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
