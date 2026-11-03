import { useQuery } from "@tanstack/react-query";
import { Suspense } from "react";

import { conversationsQuery } from "@/api/messages/queries";
import { AppShell } from "@/shared/components/app-shell";
import { useIsDesktop } from "@/shared/hooks/use-media-query";
import { cn } from "@/shared/lib/utils";

import { ConversationList, EmptyConversations } from "../components/conversation-list";
import { ConversationView } from "../components/conversation-view";

interface MessagesPageProps {
  viewerId: string;
  playerId?: string;
}

// MSG-02, MSG-03, D-081: on desktop the list and the open conversation side by side, the newest by default.
export const MessagesPage = ({ viewerId, playerId }: MessagesPageProps) => {
  const isDesktop = useIsDesktop();
  const { data: conversations } = useQuery(conversationsQuery);
  const openPlayerId = playerId ?? (isDesktop ? conversations?.[0]?.otherPlayer.id : undefined);
  const list =
    conversations?.length === 0 ? (
      <EmptyConversations />
    ) : (
      conversations && (
        <ConversationList
          conversations={conversations}
          viewerId={viewerId}
          selectedPlayerId={isDesktop ? openPlayerId : undefined}
        />
      )
    );

  if (!isDesktop && playerId) {
    return (
      <AppShell active="messages" isFullScreen>
        <ConversationView key={playerId} viewerId={viewerId} playerId={playerId} isPane={false} />
      </AppShell>
    );
  }
  if (!isDesktop) {
    return (
      <AppShell active="messages">
        <main className="flex w-full flex-col gap-5">
          <h1 className="pr-14 text-title-1">Wiadomości</h1>
          {list}
        </main>
      </AppShell>
    );
  }
  return (
    <AppShell active="messages" isFullScreen>
      <div className="flex h-full gap-8">
        <main
          className={cn(
            "flex shrink-0 flex-col gap-6 overflow-y-auto pt-10 pb-6",
            conversations?.length === 0 ? "w-full max-w-150" : "w-85",
          )}
        >
          <h1 className="text-title-1">Wiadomości</h1>
          {list}
        </main>
        {openPlayerId && (
          <Suspense>
            <ConversationView
              key={openPlayerId}
              viewerId={viewerId}
              playerId={openPlayerId}
              isPane
            />
          </Suspense>
        )}
      </div>
    </AppShell>
  );
};
