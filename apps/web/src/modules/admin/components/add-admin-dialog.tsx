import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useDeferredValue, useState } from "react";

import { useGrantAdmin } from "@/api/admin/mutations";
import { adminPlayersQuery } from "@/api/admin/queries";
import { inlineFailure } from "@/api/errors";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { showToast } from "@/shared/lib/toasts";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

import { ACCOUNT_STATUS } from "../lib/labels";
import { SheetFooter } from "./sheet-footer";

const MIN_SEARCH = 3;
const MAX_RESULTS = 5;

const GRANT_ERRORS = {
  ALREADY_ADMIN: "Ten gracz jest już adminem.",
  INVALID_STATE: "Konto tego gracza jest zawieszone.",
  ONBOARDING_REQUIRED: "Ten gracz nie ukończył jeszcze rejestracji.",
  NOT_FOUND: "Nie ma już tego konta.",
};

// ADM-06, D-087: an active player found by email or name; others are listed but cannot be chosen.
export const AddAdminDialog = ({ onClose }: { onClose: () => void }) => {
  const grant = useGrantAdmin();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = useDeferredValue(search.trim());
  const { data } = useQuery({
    ...adminPlayersQuery({ search: query, page: 1 }),
    enabled: query.length >= MIN_SEARCH,
  });
  const players = (data?.items ?? [])
    .filter((player) => player.role !== "ADMIN" && player.status !== "DELETED")
    .slice(0, MAX_RESULTS);

  return (
    <SheetDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      title="Dodaj admina"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="admin-search">Gracz</Label>
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="admin-search"
              type="search"
              placeholder="E-mail lub imię"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setSelectedId(null);
              }}
              className="pl-10"
            />
          </div>
        </div>
        {players.length > 0 && (
          <ul role="listbox" aria-label="Gracze" className="flex flex-col gap-2">
            {players.map((player) => {
              const isAvailable = player.status === "ACTIVE";
              return (
                <li key={player.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={player.id === selectedId}
                    aria-disabled={!isAvailable}
                    disabled={!isAvailable}
                    className={cn(
                      "flex w-full flex-col rounded-md bg-card px-3.5 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
                      player.id === selectedId ? "ring-2 ring-primary" : "shadow-card",
                    )}
                    onClick={() => setSelectedId(player.id)}
                  >
                    <span className="text-body font-bold">{player.displayName}</span>
                    <span className="truncate text-caption text-muted-foreground">
                      {player.email}
                    </span>
                    {!isAvailable && (
                      <span className="text-caption font-bold text-muted-foreground">
                        {ACCOUNT_STATUS[player.status].label}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-body-sm text-muted-foreground">
          Admin widzi zgłoszenia z kopiami rozmów, może zawieszać konta i nadawać rolę admina.
        </p>
        <SheetFooter
          failure={inlineFailure(grant.error, "Nie udało się nadać roli.", GRANT_ERRORS)}
        >
          <Button
            size="lg"
            disabled={!selectedId || grant.isPending}
            onClick={() => {
              if (!selectedId) {
                return;
              }
              grant.mutate(selectedId, {
                onSuccess: () => {
                  showToast({ tone: "success", title: "Rola admina nadana" });
                  onClose();
                },
              });
            }}
          >
            Nadaj rolę admina
          </Button>
          <Button variant="ghost" size="lg" onClick={onClose}>
            Anuluj
          </Button>
        </SheetFooter>
      </div>
    </SheetDialog>
  );
};
