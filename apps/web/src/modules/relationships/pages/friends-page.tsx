import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { type RelatedPlayer, relationshipsQuery } from "@/api/relationships/queries";
import { AppShell } from "@/shared/components/app-shell";
import { ErrorState } from "@/shared/ui/error-state";
import { Skeleton } from "@/shared/ui/skeleton";
import { Tabs } from "@/shared/ui/tabs";

import { AnswerFriendRequest, CancelFriendRequest } from "../components/friend-request-actions";
import { RelatedPlayerRow } from "../components/related-player-row";

export type FriendsTab = "friends" | "following" | "followers";

const tabs = () =>
  [
    ["friends", t`Znajomi`],
    ["following", t`Obserwowani`],
    ["followers", t`Obserwujący`],
  ] as const;

const EMPTY: Record<FriendsTab, string> = {
  get friends() {
    return t`Nie masz jeszcze znajomych.`;
  },
  get following() {
    return t`Nikogo jeszcze nie obserwujesz.`;
  },
  get followers() {
    return t`Nikt Cię jeszcze nie obserwuje.`;
  },
};

const SKELETON_ROWS = 3;

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-2.5">
    <h2 className="text-title-3">{title}</h2>
    <ul className="flex flex-col gap-2.5">{children}</ul>
  </section>
);

const PlayerList = ({ players }: { players: RelatedPlayer[] }) => (
  <ul className="flex flex-col gap-2.5">
    {players.map((player) => (
      <RelatedPlayerRow key={player.id} player={player} />
    ))}
  </ul>
);

const Empty = ({ tab }: { tab: FriendsTab }) => (
  <p className="rounded-lg bg-card px-6 py-7 text-center text-body text-muted-foreground shadow-card">
    {EMPTY[tab]}
  </p>
);

interface FriendsPageProps {
  viewerId: string;
  tab: FriendsTab;
  onTabChange: (tab: FriendsTab) => void;
}

// REL-05, D-101: followers are read-only; a block is the only way to stop one (D-086).
export const FriendsPage = ({ viewerId, tab, onTabChange }: FriendsPageProps) => {
  const relationships = useQuery(relationshipsQuery(viewerId));
  const data = relationships.data;
  const { incoming = [], outgoing = [] } = data?.friendRequests ?? {};
  const lists: Record<FriendsTab, RelatedPlayer[]> = {
    friends: data?.friends ?? [],
    following: data?.following ?? [],
    followers: data?.followers ?? [],
  };
  const isEmpty =
    tab === "friends"
      ? incoming.length + outgoing.length + lists.friends.length === 0
      : lists[tab].length === 0;

  return (
    <AppShell active="friends">
      <main className="flex w-full flex-col gap-5 lg:max-w-150">
        <h1 className="text-title-1">
          <Trans>Znajomi</Trans>
        </h1>
        <Tabs label={t`Znajomi`} options={tabs()} value={tab} onValueChange={onTabChange} />
        <section role="tabpanel" aria-label={tabs().find(([value]) => value === tab)?.[1]}>
          {relationships.isPending && (
            <div role="status" aria-label={t`Wczytywanie`} className="flex flex-col gap-2.5">
              {Array.from({ length: SKELETON_ROWS }, (_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-lg bg-card p-4 shadow-card"
                >
                  <Skeleton className="size-11" />
                  <div className="flex flex-1 flex-col gap-2">
                    <Skeleton className="h-3.5 w-2/5" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          )}
          {relationships.isError && data === undefined && (
            <ErrorState
              message={t`Nie udało się wczytać listy.`}
              isRetrying={relationships.isFetching}
              onRetry={() => void relationships.refetch()}
              className="rounded-lg bg-card px-6 py-7 shadow-card"
            />
          )}
          {data && isEmpty && <Empty tab={tab} />}
          {data && !isEmpty && tab !== "friends" && <PlayerList players={lists[tab]} />}
          {data && !isEmpty && tab === "friends" && (
            <div className="flex flex-col gap-6">
              {incoming.length > 0 && (
                <Section title={t`Zaproszenia do znajomych`}>
                  {incoming.map((request) => (
                    <RelatedPlayerRow key={request.id} player={request.sender}>
                      <AnswerFriendRequest requestId={request.id} />
                    </RelatedPlayerRow>
                  ))}
                </Section>
              )}
              {lists.friends.length > 0 && (
                <Section title={t`Znajomi`}>
                  {lists.friends.map((player) => (
                    <RelatedPlayerRow key={player.id} player={player} />
                  ))}
                </Section>
              )}
              {outgoing.length > 0 && (
                <Section title={t`Wysłane`}>
                  {outgoing.map((request) => (
                    <RelatedPlayerRow
                      key={request.id}
                      player={request.receiver}
                      action={<CancelFriendRequest requestId={request.id} />}
                    />
                  ))}
                </Section>
              )}
            </div>
          )}
        </section>
      </main>
    </AppShell>
  );
};
