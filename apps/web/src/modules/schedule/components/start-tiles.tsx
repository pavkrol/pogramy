import { t } from "@lingui/core/macro";
import {
  CalendarClock,
  CalendarDays,
  Mail,
  MessageSquareText,
  SquareCheck,
  UserX,
} from "lucide-react";

import { NavCard, NavCardButton } from "@/shared/components/nav-card";
import { cn } from "@/shared/lib/utils";

import type { StartTile } from "../lib/start-tiles";

interface TileProps {
  tile: StartTile;
  onRate: () => void;
  onAbsence: () => void;
}

const TileLink = ({ tile, onRate, onAbsence }: TileProps) => {
  const common = { size: "md", tone: tile.tone, description: tile.lines } as const;
  switch (tile.kind) {
    case "invitations":
      return (
        <NavCard
          {...common}
          to="/invitations"
          search={{ tab: tile.tab === "sent" ? "sent" : undefined }}
          icon={Mail}
          title={t`Zaproszenia`}
        />
      );
    case "changes":
      return (
        <NavCard
          {...common}
          to="/"
          hash={`day-${tile.day}`}
          icon={CalendarDays}
          title={t`Zmiany w grach`}
        />
      );
    case "absence":
      return (
        <NavCardButton
          {...common}
          icon={UserX}
          title={t`Nieobecność na meczu`}
          onClick={onAbsence}
        />
      );
    case "ratings":
      return <NavCardButton {...common} icon={SquareCheck} title={t`Oceń grę`} onClick={onRate} />;
    case "availability":
      return <NavCard {...common} to="/availability" icon={CalendarClock} title={t`Dostępność`} />;
    case "messages":
      return <NavCard {...common} to="/messages" icon={MessageSquareText} title={t`Wiadomości`} />;
  }
};

// D-085: two per row on phones and tablets, an odd last tile takes the whole row; a column on desktop.
interface StartTilesProps {
  tiles: StartTile[];
  onRate: () => void;
  onAbsence: () => void;
  className?: string;
}

export const StartTiles = ({ tiles, onRate, onAbsence, className }: StartTilesProps) => (
  <div className={cn("flex flex-wrap gap-3 lg:flex-col", className)}>
    {tiles.map((tile) => (
      <div key={`${tile.kind}-${tile.tone}`} className="flex grow basis-2/5 lg:basis-auto">
        <TileLink tile={tile} onRate={onRate} onAbsence={onAbsence} />
      </div>
    ))}
  </div>
);
