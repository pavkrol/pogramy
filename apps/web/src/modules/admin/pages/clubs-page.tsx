import { ADMIN_PAGE_SIZE, ADMIN_PAGE_SIZES } from "@pogramy/validation";
import { usePrefetchQuery, useQuery } from "@tanstack/react-query";
import { Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { useSetClubActive } from "@/api/admin/mutations";
import { type AdminClub, adminClubsQuery, type ClubSortField } from "@/api/admin/queries";
import { SearchField } from "@/shared/components/search-field";
import { TableAction } from "@/shared/components/table-action";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  DataTable,
  DataTableCell,
  DataTableEmpty,
  DataTableRow,
  Pagination,
} from "@/shared/ui/data-table";

import { AdminHeader, AdminShell, AdminToolbar } from "../components/admin-shell";
import { ClubDialog } from "../components/club-dialog";
import { type AdminSearchParams, nextSort } from "../lib/search-params";

const COLUMNS = [
  { label: "Nazwa", className: "w-1/4", sortKey: "NAME" as const },
  { label: "Miasto", className: "w-1/7", sortKey: "CITY" as const },
  { label: "Adres", className: "w-1/4" },
  { label: "Gracze", className: "w-1/10", sortKey: "PLAYERS" as const },
  { label: "Status", className: "w-1/8", sortKey: "STATUS" as const },
  { label: "Akcje", className: "w-1/8" },
];

const DEFAULT_SORT = { key: "NAME", direction: "ASC" } as const;

export type ClubsSearch = AdminSearchParams<never, ClubSortField>;

interface ClubsPageProps {
  viewerId: string;
  params: ClubsSearch;
  onParamsChange: (params: ClubsSearch) => void;
}

// ADM-01, D-018, D-087: hiding needs no confirmation and keeps the club's history.
export const ClubsPage = ({ viewerId, params, onParamsChange }: ClubsPageProps) => {
  const page = params.page ?? 1;
  const pageSize = params.size ?? ADMIN_PAGE_SIZE;
  const sort = {
    key: params.sort ?? DEFAULT_SORT.key,
    direction: params.dir ?? DEFAULT_SORT.direction,
  };
  const [edited, setEdited] = useState<AdminClub | "new" | null>(null);
  const setActive = useSetClubActive();
  const filter = {
    pageSize,
    search: params.q,
    page,
    sortBy: sort.key,
    sortDirection: sort.direction,
  };
  const list = useQuery(adminClubsQuery(filter));
  const { data, isPending, isPlaceholderData } = list;
  // D-088: the next page loads in the background, so moving to it is instant.
  const hasNextPage = data !== undefined && page * pageSize < data.total;
  usePrefetchQuery(adminClubsQuery({ ...filter, page: hasNextPage ? page + 1 : page }));

  return (
    <AdminShell isTable>
      <AdminHeader
        viewerId={viewerId}
        tab="/admin/clubs"
        action={
          <Button onClick={() => setEdited("new")}>
            <Plus aria-hidden />
            Dodaj klub
          </Button>
        }
      />
      <AdminToolbar
        search={
          <SearchField
            label="Szukaj klubu"
            value={params.q ?? ""}
            onSearch={(q) => onParamsChange({ ...params, q: q || undefined, page: undefined })}
          />
        }
      />
      <DataTable
        isLoading={isPending}
        failure={
          list.isError && data === undefined
            ? {
                message: "Nie udało się wczytać klubów.",
                isRetrying: list.isFetching,
                onRetry: () => void list.refetch(),
              }
            : undefined
        }
        isUpdating={isPlaceholderData}
        label="Kluby"
        columns={COLUMNS}
        sort={sort}
        onSortChange={(key) => onParamsChange({ ...params, ...nextSort(sort, key, DEFAULT_SORT) })}
        footer={
          <Pagination
            label="Kluby"
            page={page}
            pageSize={pageSize}
            total={data?.total ?? 0}
            onPageChange={(next) => onParamsChange({ ...params, page: next })}
            pageSizes={ADMIN_PAGE_SIZES}
            onPageSizeChange={(size) =>
              onParamsChange({
                ...params,
                size: size === ADMIN_PAGE_SIZE ? undefined : size,
                page: undefined,
              })
            }
            isLoading={isPending}
            isUpdating={isPlaceholderData}
          />
        }
      >
        {data?.items.length === 0 && (
          <DataTableEmpty columns={COLUMNS.length}>Brak klubów.</DataTableEmpty>
        )}
        {data?.items.map((club) => (
          <DataTableRow key={club.id}>
            <DataTableCell className="font-bold">{club.name}</DataTableCell>
            <DataTableCell className="text-muted-foreground">{club.city}</DataTableCell>
            <DataTableCell className="text-muted-foreground">{club.address ?? "—"}</DataTableCell>
            <DataTableCell className="text-muted-foreground">{club.playerCount}</DataTableCell>
            <DataTableCell>
              <Badge tone={club.active ? "success" : "neutral"}>
                {club.active ? "Aktywny" : "Ukryty"}
              </Badge>
            </DataTableCell>
            <DataTableCell className="overflow-visible">
              <span className="flex">
                <TableAction label="Edytuj" icon={Pencil} onClick={() => setEdited(club)} />
                <TableAction
                  label={club.active ? "Ukryj" : "Pokaż"}
                  icon={club.active ? EyeOff : Eye}
                  disabled={setActive.isPending && setActive.variables.id === club.id}
                  onClick={() => setActive.mutate({ id: club.id, active: !club.active })}
                />
              </span>
            </DataTableCell>
          </DataTableRow>
        ))}
      </DataTable>
      {edited && (
        <ClubDialog club={edited === "new" ? undefined : edited} onClose={() => setEdited(null)} />
      )}
    </AdminShell>
  );
};
