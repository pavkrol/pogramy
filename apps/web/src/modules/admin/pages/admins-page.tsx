import { useQuery } from "@tanstack/react-query";
import { Plus, Undo2 } from "lucide-react";
import { useState } from "react";

import { useRevokeAdmin } from "@/api/admin/mutations";
import { adminsQuery } from "@/api/admin/queries";
import { failureMessage } from "@/api/errors";
import { isUnhandledFailure } from "@/api/failures";
import { EventTime } from "@/shared/components/event-time";
import { TableAction } from "@/shared/components/table-action";
import { showToast } from "@/shared/lib/toasts";
import { Button } from "@/shared/ui/button";
import { DataTable, DataTableCell, DataTableRow, Pagination } from "@/shared/ui/data-table";

import { AddAdminDialog } from "../components/add-admin-dialog";
import { AdminHeader, AdminShell, AdminToolbar } from "../components/admin-shell";

const COLUMNS = [
  { label: "Admin", className: "w-1/4" },
  { label: "E-mail", className: "w-1/4" },
  { label: "Admin od", className: "w-1/6" },
  { label: "Nadał", className: "w-1/6" },
  { label: "Akcje", className: "w-1/8" },
];

// ADM-06, D-087: never the own role; the first admin was set in the database.
export const AdminsPage = ({ viewerId }: { viewerId: string }) => {
  const list = useQuery(adminsQuery);
  const { data: admins = [], isPending } = list;
  const revoke = useRevokeAdmin();
  const [isAdding, setIsAdding] = useState(false);

  const revokeRole = (playerId: string) =>
    revoke.mutate(playerId, {
      onSuccess: () => showToast({ tone: "success", title: "Rola admina odebrana" }),
      onError: (error) => {
        if (!isUnhandledFailure(error)) {
          showToast({ tone: "error", title: failureMessage(error, "Nie udało się odebrać roli.") });
        }
      },
    });

  return (
    <AdminShell isTable>
      <AdminHeader
        viewerId={viewerId}
        tab="/admin/admins"
        action={
          <Button onClick={() => setIsAdding(true)}>
            <Plus aria-hidden />
            Dodaj admina
          </Button>
        }
      />
      <AdminToolbar />
      <DataTable
        isLoading={isPending}
        failure={
          list.isError && list.data === undefined
            ? {
                message: "Nie udało się wczytać adminów.",
                isRetrying: list.isFetching,
                onRetry: () => void list.refetch(),
              }
            : undefined
        }
        label="Admini"
        columns={COLUMNS}
        footer={
          <Pagination
            label="Admini"
            page={1}
            pageSize={Math.max(admins.length, 1)}
            total={admins.length}
            onPageChange={() => undefined}
          />
        }
      >
        {admins.map(({ player, grantedAt, grantedBy }) => (
          <DataTableRow key={player.id}>
            <DataTableCell className="font-bold">{player.displayName}</DataTableCell>
            <DataTableCell className="text-muted-foreground">{player.email}</DataTableCell>
            <DataTableCell className="text-muted-foreground">
              {grantedAt ? <EventTime instant={grantedAt} /> : "—"}
            </DataTableCell>
            <DataTableCell className="text-muted-foreground">
              {grantedBy?.displayName ?? "—"}
            </DataTableCell>
            <DataTableCell className="overflow-visible">
              <TableAction
                label="Odbierz rolę"
                icon={Undo2}
                disabled={
                  player.id === viewerId || (revoke.isPending && revoke.variables === player.id)
                }
                onClick={() => revokeRole(player.id)}
              />
            </DataTableCell>
          </DataTableRow>
        ))}
      </DataTable>
      {isAdding && <AddAdminDialog onClose={() => setIsAdding(false)} />}
    </AdminShell>
  );
};
