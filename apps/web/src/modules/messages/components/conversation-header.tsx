import { Link, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";

import type { Conversation } from "@/api/messages/queries";
import { Avatar } from "@/shared/components/avatar";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

const BackButton = () => {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const navigate = useNavigate();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Wróć"
      className="size-11 bg-card shadow-card hover:bg-card"
      onClick={() => (canGoBack ? router.history.back() : void navigate({ to: "/messages" }))}
    >
      <ChevronLeft className="size-5.5" aria-hidden />
    </Button>
  );
};

interface ConversationHeaderProps {
  otherPlayer: Conversation["otherPlayer"];
  hasBackButton: boolean;
}

// D-081: floats over the conversation; the name opens the profile.
export const ConversationHeader = ({ otherPlayer, hasBackButton }: ConversationHeaderProps) => (
  <div className="flex items-center gap-2.5">
    {hasBackButton && <BackButton />}
    <div className="flex h-11 items-center gap-2.5 rounded-full bg-card pr-4 pl-1 shadow-card">
      <Avatar
        className={cn("size-9", otherPlayer.isDeleted && "bg-neutral-subtle text-neutral-border")}
      />
      {otherPlayer.isDeleted ? (
        <span className="text-body font-extrabold text-muted-foreground">Usunięte konto</span>
      ) : (
        <Link
          to="/players/$playerId"
          params={{ playerId: otherPlayer.id }}
          className="text-body font-extrabold outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {otherPlayer.displayName}
        </Link>
      )}
    </div>
  </div>
);
