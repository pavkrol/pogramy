import { CalendarClock, CalendarDays, Mail, MessageSquareText } from "lucide-react";

import { NavCard } from "@/shared/components/nav-card";
import { cn } from "@/shared/lib/utils";

import type { StartTile } from "../lib/start-tiles";

const TileLink = ({ tile }: { tile: StartTile }) => {
  const common = { size: "md", tone: tile.tone, description: tile.lines } as const;
  switch (tile.kind) {
    case "invitations":
      return (
        <NavCard
          {...common}
          to="/invitations"
          search={{ tab: tile.tab === "sent" ? "sent" : undefined }}
          icon={Mail}
          title="Zaproszenia"
        />
      );
    case "changes":
      return (
        <NavCard
          {...common}
          to="/"
          hash={`day-${tile.day}`}
          icon={CalendarDays}
          title="Zmiany w grach"
        />
      );
    case "availability":
      return <NavCard {...common} to="/availability" icon={CalendarClock} title="Dostępność" />;
    case "messages":
      return <NavCard {...common} to="/messages" icon={MessageSquareText} title="Wiadomości" />;
  }
};

// D-085: two per row on phones and tablets, an odd last tile takes the whole row; a column on desktop.
export const StartTiles = ({ tiles, className }: { tiles: StartTile[]; className?: string }) => (
  <div className={cn("flex flex-wrap gap-3 lg:flex-col", className)}>
    {tiles.map((tile) => (
      <div key={`${tile.kind}-${tile.tone}`} className="flex grow basis-2/5 lg:basis-auto">
        <TileLink tile={tile} />
      </div>
    ))}
  </div>
);
