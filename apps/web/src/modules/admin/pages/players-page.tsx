import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { ADMIN_PAGE_SIZE, ADMIN_PAGE_SIZES } from "@pogramy/validation";
import { usePrefetchQuery, useQuery } from "@tanstack/react-query";
import { Ban, Eye, Flag, FlagOff, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";

import { useRestorePlayer, useSetNoShowDisputesBlocked } from "@/api/admin/mutations";
import type { AccountStatus, AdminPlayerRow, PlayerSortField } from "@/api/admin/queries";
import { adminPlayersQuery } from "@/api/admin/queries";
import { EventTime } from "@/shared/components/event-time";
import { FilterChips } from "@/shared/components/filter-chips";
import { SearchField } from "@/shared/components/search-field";
import { TableAction, TableActionLink, TableActionMenu } from "@/shared/components/table-action";
import { showToast } from "@/shared/lib/toasts";
import { Badge } from "@/shared/ui/badge";
import {
  DataTable,
  DataTableCell,
  DataTableEmpty,
  DataTableRow,
  Pagination,
} from "@/shared/ui/data-table";

import { AdminHeader, AdminShell, AdminToolbar } from "../components/admin-shell";
import { DeletePlayerDialog } from "../components/delete-player-dialog";
import { SuspendDialog } from "../components/suspend-dialog";
import { ACCOUNT_STATUS } from "../lib/labels";
import { type AdminSearchParams, nextSort } from "../lib/search-params";

type StatusFilter = AccountStatus | "ALL";

const filters = () =>
  [
    ["ALL", t`Wszyscy`],
    ["ACTIVE", t`Aktywni`],
    ["SUSPENDED", t`Zawieszeni`],
    ["DELETED", t`Usunięci`],
  ] as const;

const COLUMNS = [
  {
    get label() {
      return t`Gracz`;
    },
    className: "w-1/5",
    sortKey: "NAME" as const,
  },
  {
    get label() {
      return t`E-mail`;
    },
    className: "w-1/3",
    sortKey: "EMAIL" as const,
  },
  {
    get label() {
      return t`Dołączył`;
    },
    className: "w-1/6",
    sortKey: "CREATED_AT" as const,
  },
  {
    get label() {
      return t`Status`;
    },
    className: "w-1/6",
    sortKey: "STATUS" as const,
  },
  {
    get label() {
      return t`Akcje`;
    },
    className: "w-1/8",
  },
];

const DEFAULT_SORT = { key: "CREATED_AT", direction: "DESC" } as const;

export type PlayersSearch = AdminSearchParams<StatusFilter, PlayerSortField>;

interface PlayerActionsProps {
  player: AdminPlayerRow;
  onSuspend: () => void;
  onDelete: () => void;
}

// D-087, D-092, D-093: the profile exists only for an active account; admins lose the role before a suspension or a deletion.
const PlayerActions = ({ player, onSuspend, onDelete }: PlayerActionsProps) => {
  const restore = useRestorePlayer();
  const setBlocked = useSetNoShowDisputesBlocked();
  const isBlocked = player.areNoShowDisputesBlocked;
  if (player.status === "DELETED") {
    return null;
  }
  return (
    <span className="flex">
      {player.status === "ACTIVE" ? (
        <TableActionLink
          to="/players/$playerId"
          params={{ playerId: player.id }}
          label={t`Podgląd profilu`}
          icon={Eye}
        />
      ) : (
        <TableAction label={t`Podgląd profilu`} icon={Eye} disabled />
      )}
      {(player.status === "ACTIVE" || player.status === "ONBOARDING") &&
        player.role !== "ADMIN" && (
          <TableAction label={t`Zawieś konto`} icon={Ban} onClick={onSuspend} />
        )}
      {player.status === "SUSPENDED" && (
        <TableAction
          label={t`Przywróć konto`}
          icon={Undo2}
          disabled={restore.isPending}
          onClick={() =>
            restore.mutate(player.id, {
              onSuccess: () => showToast({ tone: "success", title: t`Konto przywrócone` }),
            })
          }
        />
      )}
      <TableActionMenu
        actions={[
          {
            label: isBlocked ? t`Odblokuj spory o nieobecność` : t`Zablokuj spory o nieobecność`,
            icon: isBlocked ? Flag : FlagOff,
            disabled: setBlocked.isPending,
            onClick: () =>
              setBlocked.mutate(
                { playerId: player.id, isBlocked: !isBlocked },
                {
                  onSuccess: () =>
                    showToast({
                      tone: "success",
                      title: isBlocked ? t`Spory odblokowane` : t`Spory zablokowane`,
                    }),
                },
              ),
          },
          ...(player.role === "ADMIN"
            ? []
            : [{ label: t`Usuń konto`, icon: Trash2, isDestructive: true, onClick: onDelete }]),
        ]}
      />
    </span>
  );
};

interface PlayersPageProps {
  viewerId: string;
  params: PlayersSearch;
  onParamsChange: (params: PlayersSearch) => void;
}

// ADM-04, D-087: every account, by name or email; newest first.
export const PlayersPage = ({ viewerId, params, onParamsChange }: PlayersPageProps) => {
  const status = params.status ?? "ALL";
  const page = params.page ?? 1;
  const pageSize = params.size ?? ADMIN_PAGE_SIZE;
  const sort = {
    key: params.sort ?? DEFAULT_SORT.key,
    direction: params.dir ?? DEFAULT_SORT.direction,
  };
  const [suspended, setSuspended] = useState<AdminPlayerRow | null>(null);
  const [deleted, setDeleted] = useState<AdminPlayerRow | null>(null);
  const filter = {
    pageSize,
    status: status === "ALL" ? undefined : status,
    search: params.q,
    page,
    sortBy: sort.key,
    sortDirection: sort.direction,
  };
  const list = useQuery(adminPlayersQuery(filter));
  const { data, isPending, isPlaceholderData } = list;
  // D-088: the next page loads in the background, so moving to it is instant.
  const hasNextPage = data !== undefined && page * pageSize < data.total;
  usePrefetchQuery(adminPlayersQuery({ ...filter, page: hasNextPage ? page + 1 : page }));

  return (
    <AdminShell isTable>
      <AdminHeader viewerId={viewerId} tab="/admin/players" />
      <AdminToolbar
        filters={
          <FilterChips
            label={t`Status`}
            options={filters()}
            value={status}
            onValueChange={(value) =>
              onParamsChange({
                ...params,
                status: value === "ALL" ? undefined : value,
                page: undefined,
              })
            }
          />
        }
        search={
          <SearchField
            label={t`Szukaj po e-mailu lub imieniu`}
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
                message: t`Nie udało się wczytać graczy.`,
                isRetrying: list.isFetching,
                onRetry: () => void list.refetch(),
              }
            : undefined
        }
        isUpdating={isPlaceholderData}
        label={t`Gracze`}
        columns={COLUMNS}
        sort={sort}
        onSortChange={(key) => onParamsChange({ ...params, ...nextSort(sort, key, DEFAULT_SORT) })}
        footer={
          <Pagination
            label={t`Gracze`}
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
          <DataTableEmpty columns={COLUMNS.length}>
            <Trans>Brak graczy.</Trans>
          </DataTableEmpty>
        )}
        {data?.items.map((player) => (
          <DataTableRow key={player.id}>
            <DataTableCell className="font-bold">
              {player.status === "DELETED" ? t`Usunięte konto` : player.displayName}
            </DataTableCell>
            <DataTableCell className="text-muted-foreground">{player.email ?? "—"}</DataTableCell>
            <DataTableCell className="text-muted-foreground">
              <EventTime instant={player.createdAt} />
            </DataTableCell>
            <DataTableCell>
              <Badge tone={ACCOUNT_STATUS[player.status].tone}>
                {ACCOUNT_STATUS[player.status].label}
              </Badge>
            </DataTableCell>
            <DataTableCell className="overflow-visible">
              <PlayerActions
                player={player}
                onSuspend={() => setSuspended(player)}
                onDelete={() => setDeleted(player)}
              />
            </DataTableCell>
          </DataTableRow>
        ))}
      </DataTable>
      {suspended && <SuspendDialog player={suspended} onClose={() => setSuspended(null)} />}
      {deleted && <DeletePlayerDialog player={deleted} onClose={() => setDeleted(null)} />}
    </AdminShell>
  );
};
