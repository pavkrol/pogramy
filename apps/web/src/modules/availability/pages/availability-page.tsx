import { useSuspenseQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";

import { availabilityQuery } from "@/shared/availability/availability-query";
import { clubsQuery } from "@/shared/clubs/clubs-query";
import { AppShell } from "@/shared/components/app-shell";
import { Button } from "@/shared/ui/button";

import { ClubsCard } from "../components/clubs-card";
import { DeleteTermDialog } from "../components/delete-term-dialog";
import { QuickStart } from "../components/quick-start";
import { TermDialog, type TermTarget } from "../components/term-dialog";
import { type SavedTerm, TermsList } from "../components/terms-list";
import { useAvailabilityMutations } from "../hooks";
import { groupRecurring, oneOffTerms } from "../terms";

export const AvailabilityPage = ({ playerId }: { playerId: string }) => {
  const { data: availability } = useSuspenseQuery(availabilityQuery(playerId));
  const { data: clubs } = useSuspenseQuery(clubsQuery);
  const mutations = useAvailabilityMutations(playerId);
  const [target, setTarget] = useState<TermTarget | null>(null);
  const [deleting, setDeleting] = useState<SavedTerm | null>(null);
  const groups = groupRecurring(availability.recurringWindows);
  const oneOffs = oneOffTerms(availability.oneOffWindows);
  const firstVisit = groups.length === 0 && oneOffs.length === 0;

  const quickStart = firstVisit && <QuickStart mutations={mutations} />;
  const clubsCard = <ClubsCard declared={availability.clubs} clubs={clubs} mutations={mutations} />;

  return (
    <AppShell active="availability">
      <div className="flex gap-12">
        <main className="flex w-full max-w-150 flex-col gap-6">
          <div className="flex flex-col gap-2 pr-14 lg:pr-0">
            <h1 className="text-title-1">Kiedy możesz pograć?</h1>
            <p className="font-medium text-muted-foreground">
              W tych terminach inni zobaczą Cię, gdy będzie im brakowało gracza. Dotyczy wszystkich
              Twoich klubów.
            </p>
          </div>
          <div>
            <Button size="lg" className="w-auto" onClick={() => setTarget({ kind: "new" })}>
              <Plus className="size-4.5" aria-hidden strokeWidth={2.4} />
              Dodaj termin
            </Button>
          </div>
          <div className="flex flex-col gap-6 lg:hidden">{quickStart}</div>
          <TermsList groups={groups} oneOffs={oneOffs} onEdit={setTarget} onDelete={setDeleting} />
          <div className="lg:hidden">{clubsCard}</div>
        </main>
        <aside className="hidden w-75 shrink-0 flex-col gap-5 pt-1 lg:flex">
          {quickStart}
          {clubsCard}
        </aside>
      </div>
      <TermDialog target={target} mutations={mutations} onClose={() => setTarget(null)} />
      <DeleteTermDialog term={deleting} mutations={mutations} onClose={() => setDeleting(null)} />
    </AppShell>
  );
};
