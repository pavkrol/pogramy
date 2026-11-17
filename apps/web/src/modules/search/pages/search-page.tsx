import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays, LinkIcon, Repeat } from "lucide-react";
import { useState } from "react";

import { availabilityQuery } from "@/api/availability/queries";
import { clubsQuery } from "@/api/clubs/queries";
import { AppShell } from "@/shared/components/app-shell";
import { ClubsCard } from "@/shared/components/clubs-card";
import { NavCard, NavRow } from "@/shared/components/nav-card";
import { SheetDialog } from "@/shared/components/sheet-dialog";

export const SearchPage = ({ playerId }: { playerId: string }) => {
  const { data: availability } = useSuspenseQuery(availabilityQuery(playerId));
  const { data: clubs } = useSuspenseQuery(clubsQuery);
  const [isInviteOpen, setIsInviteOpen] = useState(false);

  return (
    <AppShell active="search">
      <main className="flex w-full flex-col gap-6 lg:max-w-225">
        <h1 className="text-title-1">Szukam gracza</h1>
        <div className="flex flex-col gap-3 lg:gap-4">
          <div className="flex flex-col gap-3 md:flex-row lg:gap-4">
            <NavCard
              to="/search/slot"
              icon={CalendarDays}
              title="Na konkretny termin"
              description="Znajdź brakującego gracza do meczu"
            />
            <NavCard
              to="/search/club-players"
              icon={Repeat}
              title="Do regularnej gry"
              description="Na wspólne mecze, treningi, turnieje"
            />
          </div>
          <NavRow
            icon={LinkIcon}
            title="Zaproś do aplikacji"
            description="Jednorazowy link dla osoby, z którą grasz"
            onClick={() => setIsInviteOpen(true)}
          />
          <ClubsCard declared={availability.clubs} clubs={clubs} playerId={playerId} />
        </div>
      </main>
      <SheetDialog open={isInviteOpen} onOpenChange={setIsInviteOpen} title="Zaproś do aplikacji">
        <p className="text-body">Zostanie dodane w REF-01.</p>
      </SheetDialog>
    </AppShell>
  );
};
