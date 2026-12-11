import { Trans } from "@lingui/react/macro";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";

import { availabilityQuery } from "@/api/availability/queries";
import { clubsQuery } from "@/api/clubs/queries";
import { AppShell } from "@/shared/components/app-shell";
import { ClubsCard } from "@/shared/components/clubs-card";
import { Button } from "@/shared/ui/button";

import { DeleteWindowDialog } from "../components/delete-window-dialog";
import { QuickStart } from "../components/quick-start";
import { WindowDialog, type WindowTarget } from "../components/window-dialog";
import { type SavedWindow, WindowsList } from "../components/windows-list";
import { groupRecurring, oneOffWindowItems } from "../lib/windows";

export const AvailabilityPage = ({ playerId }: { playerId: string }) => {
  const { data: availability } = useSuspenseQuery(availabilityQuery(playerId));
  const { data: clubs } = useSuspenseQuery(clubsQuery);
  const [target, setTarget] = useState<WindowTarget | null>(null);
  const [toDelete, setToDelete] = useState<SavedWindow | null>(null);
  const groups = groupRecurring(availability.recurringWindows);
  const oneOffs = oneOffWindowItems(availability.oneOffWindows);
  const firstVisit = groups.length === 0 && oneOffs.length === 0;

  const quickStart = firstVisit && <QuickStart playerId={playerId} />;
  const clubsCard = <ClubsCard declared={availability.clubs} clubs={clubs} playerId={playerId} />;

  return (
    <AppShell active="availability">
      <div className="flex gap-12">
        <main className="flex w-full max-w-150 flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-title-1">
              <Trans>Kiedy możesz pograć?</Trans>
            </h1>
            <p className="font-medium text-muted-foreground">
              <Trans>
                W tych terminach inni zobaczą Cię, gdy będzie im brakowało gracza. Dotyczy
                wszystkich Twoich klubów.
              </Trans>
            </p>
          </div>
          <div>
            <Button size="lg" className="w-auto" onClick={() => setTarget({ kind: "new" })}>
              <Plus className="size-4.5" aria-hidden strokeWidth={2.4} />
              <Trans>Dodaj termin</Trans>
            </Button>
          </div>
          <div className="flex flex-col gap-6 lg:hidden">{quickStart}</div>
          <WindowsList
            groups={groups}
            oneOffs={oneOffs}
            onEdit={setTarget}
            onDelete={setToDelete}
          />
          <div className="lg:hidden">{clubsCard}</div>
        </main>
        <aside className="hidden w-75 shrink-0 flex-col gap-5 pt-1 lg:flex">
          {quickStart}
          {clubsCard}
        </aside>
      </div>
      <WindowDialog target={target} playerId={playerId} onClose={() => setTarget(null)} />
      <DeleteWindowDialog saved={toDelete} playerId={playerId} onClose={() => setToDelete(null)} />
    </AppShell>
  );
};
