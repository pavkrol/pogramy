import { t } from "@lingui/core/macro";
import { useQuery, useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useEffect, useLayoutEffect, useRef } from "react";

import { useMarkConversationRead } from "@/api/messages/mutations";
import { conversationQuery, entriesAfterQuery } from "@/api/messages/queries";
import { cn } from "@/shared/lib/utils";

import { toTimeline } from "../lib/entries";
import { closedNote } from "../lib/other-player";
import { Composer } from "./composer";
import { ConversationHeader } from "./conversation-header";
import { DaySeparator, InvitationEntry, MessageBubble } from "./timeline-items";

const LOAD_OLDER_WITHIN_PX = 200;
const NEAR_BOTTOM_PX = 120;

interface ConversationViewProps {
  viewerId: string;
  playerId: string;
  // On desktop the conversation is a pane next to the list; elsewhere it is the whole page.
  isPane: boolean;
}

// MSG-02, D-081: the newest messages at the bottom; scrolling up loads older ones.
export const ConversationView = ({ viewerId, playerId, isPane }: ConversationViewProps) => {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useSuspenseInfiniteQuery(
    conversationQuery(playerId),
  );
  const [newest] = data.pages;
  const { data: newer = [] } = useQuery(
    entriesAfterQuery(playerId, newest?.entries.newestCursor ?? null),
  );
  const entries = [...data.pages].reverse().flatMap((page) => page.entries.entries);
  const items = toTimeline([...entries, ...newer], viewerId);
  const markRead = useMarkConversationRead();
  const { mutate: markAsRead } = markRead;

  const scrollRef = useRef<HTMLDivElement>(null);
  const firstKeyRef = useRef<string | null>(null);
  const countRef = useRef(0);
  const isAtBottomRef = useRef(true);
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 64,
    getItemKey: (index) => items[index]?.key ?? index,
    overscan: 8,
  });

  const lastOtherId = [...entries, ...newer]
    .filter((entry) => entry.__typename === "Message" && entry.author.id !== viewerId)
    .at(-1)?.id;
  useEffect(() => {
    if (newest?.id) {
      markAsRead(playerId);
    }
  }, [newest?.id, lastOtherId, playerId, markAsRead]);

  // Older entries load above: keep the one that was on top in place; new ones at the bottom follow.
  useLayoutEffect(() => {
    const firstKey = items[0]?.key ?? null;
    const previousFirst = firstKeyRef.current;
    if (previousFirst && firstKey !== previousFirst) {
      const index = items.findIndex((item) => item.key === previousFirst);
      if (index > 0) {
        virtualizer.scrollToIndex(index, { align: "start" });
      }
    } else if (items.length !== countRef.current && isAtBottomRef.current && items.length > 0) {
      virtualizer.scrollToIndex(items.length - 1, { align: "end" });
    }
    firstKeyRef.current = firstKey;
    countRef.current = items.length;
  }, [items, virtualizer]);

  const onScroll = () => {
    const element = scrollRef.current;
    if (!element) {
      return;
    }
    isAtBottomRef.current =
      element.scrollHeight - element.scrollTop - element.clientHeight < NEAR_BOTTOM_PX;
    if (element.scrollTop < LOAD_OLDER_WITHIN_PX && hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  };

  if (!newest) {
    return null;
  }
  const waitingNote = newest.isWaitingForReply
    ? t`Limit wysłanych wiadomości przekroczony. Zaczekaj na odpowiedź.`
    : undefined;

  return (
    <section
      aria-label={t`Rozmowa`}
      className={cn("relative h-full", isPane ? "max-w-160 min-w-0 flex-1" : "mx-auto max-w-140")}
    >
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="h-full overflow-y-auto overscroll-contain mask-fade-composer"
      >
        <div
          className={cn(
            "flex min-h-full flex-col justify-end pt-22 pb-30",
            !isPane && "px-5 md:px-0",
          )}
        >
          <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
            {virtualizer.getVirtualItems().map((row) => {
              const item = items[row.index];
              if (!item) {
                return null;
              }
              return (
                <div
                  key={row.key}
                  ref={virtualizer.measureElement}
                  data-index={row.index}
                  className="absolute inset-x-0 top-0 flex flex-col px-1 pb-2"
                  style={{ transform: `translateY(${row.start}px)` }}
                >
                  {item.kind === "day" && <DaySeparator label={item.label} />}
                  {item.kind === "invitation" && (
                    <InvitationEntry invitation={item.invitation} viewerId={viewerId} />
                  )}
                  {item.kind === "message" && (
                    <MessageBubble
                      message={item.message}
                      isMine={item.isMine}
                      isLastInSeries={item.isLastInSeries}
                      time={item.time}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div
        className={cn(
          "pointer-events-none absolute",
          isPane ? "inset-x-1 top-10" : "inset-x-5 top-6 md:inset-x-0",
        )}
      >
        <ConversationHeader otherPlayer={newest.otherPlayer} hasBackButton={!isPane} />
      </div>
      {/* D-083: messages passing under the composer blur gradually instead of showing through. */}
      <div aria-hidden className="pointer-events-none absolute -inset-x-8 bottom-0 h-32">
        <div className="absolute inset-0 mask-t-from-60% mask-t-to-100% backdrop-blur-xs" />
        <div className="absolute inset-0 mask-t-from-40% mask-t-to-75% backdrop-blur-sm" />
        <div className="absolute inset-0 mask-t-from-20% mask-t-to-50% backdrop-blur-md" />
      </div>
      <div
        className={cn(
          "absolute",
          isPane ? "inset-x-1 bottom-7" : "inset-x-5 bottom-6.5 md:inset-x-0",
        )}
      >
        {newest.canWrite ? (
          <Composer playerId={playerId} waitingNote={waitingNote} />
        ) : (
          <p className="py-3.5 text-center text-body-sm text-muted-foreground">
            {closedNote(newest.otherPlayer)}
          </p>
        )}
      </div>
    </section>
  );
};
