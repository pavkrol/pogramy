import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { ADMIN_PAGE_SIZE, ADMIN_PAGE_SIZES } from "@pogramy/validation";
import { usePrefetchQuery, useQuery } from "@tanstack/react-query";

import { type AdminActionRow, adminActionsQuery } from "@/api/admin/queries";
import { EventTime } from "@/shared/components/event-time";
import { SearchField } from "@/shared/components/search-field";
import { REPORT_CATEGORY_LABELS } from "@/shared/lib/report-categories";
import {
  DataTable,
  DataTableCell,
  DataTableEmpty,
  DataTableRow,
  Pagination,
} from "@/shared/ui/data-table";
import { Tooltip } from "@/shared/ui/tooltip";

import { AdminHeader, AdminShell, AdminToolbar } from "../components/admin-shell";
import { ACTION_LABELS, changedFieldsLabel } from "../lib/labels";
import { type AdminSearchParams, nextSort } from "../lib/search-params";

const COLUMNS = [
  {
    get label() {
      return t`Data`;
    },
    className: "w-1/7",
    sortKey: "CREATED_AT" as const,
  },
  {
    get label() {
      return t`Admin`;
    },
    className: "w-1/5",
  },
  {
    get label() {
      return t`Czynność`;
    },
    className: "w-1/4",
  },
  {
    get label() {
      return t`Dotyczy`;
    },
    className: "w-1/5",
  },
  {
    get label() {
      return t`Szczegóły`;
    },
    className: "w-1/5",
  },
];

const subjectOf = (entry: AdminActionRow) =>
  entry.targetPlayer?.email ?? entry.targetClub?.name ?? entry.targetReport?.reported.email ?? "—";

const detailsOf = (entry: AdminActionRow) => {
  if (entry.reason) {
    return REPORT_CATEGORY_LABELS[entry.reason];
  }
  if (entry.changedFields.length > 0) {
    return changedFieldsLabel(entry.changedFields);
  }
  return entry.note ?? "—";
};

const DEFAULT_SORT = { key: "CREATED_AT", direction: "DESC" } as const;

export type LogSearch = AdminSearchParams<never, "CREATED_AT">;

interface LogPageProps {
  viewerId: string;
  params: LogSearch;
  onParamsChange: (params: LogSearch) => void;
}

// ADM-07, SR-PRIV-14: every admin action and every opened conversation copy, newest first.
export const LogPage = ({ viewerId, params, onParamsChange }: LogPageProps) => {
  const page = params.page ?? 1;
  const pageSize = params.size ?? ADMIN_PAGE_SIZE;
  const sort = { key: DEFAULT_SORT.key, direction: params.dir ?? DEFAULT_SORT.direction };
  const filter = { pageSize, search: params.q, page, sortDirection: sort.direction };
  const list = useQuery(adminActionsQuery(filter));
  const { data, isPending, isPlaceholderData } = list;
  // D-088: the next page loads in the background, so moving to it is instant.
  const hasNextPage = data !== undefined && page * pageSize < data.total;
  usePrefetchQuery(adminActionsQuery({ ...filter, page: hasNextPage ? page + 1 : page }));

  return (
    <AdminShell isTable>
      <AdminHeader viewerId={viewerId} tab="/admin/log" />
      <AdminToolbar
        search={
          <SearchField
            label={t`Szukaj: admin, gracz lub klub`}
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
                message: t`Nie udało się wczytać dziennika.`,
                isRetrying: list.isFetching,
                onRetry: () => void list.refetch(),
              }
            : undefined
        }
        isUpdating={isPlaceholderData}
        label={t`Dziennik`}
        columns={COLUMNS}
        sort={sort}
        onSortChange={(key) => onParamsChange({ ...params, ...nextSort(sort, key, DEFAULT_SORT) })}
        footer={
          <Pagination
            label={t`Wpisy`}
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
            <Trans>Brak wpisów.</Trans>
          </DataTableEmpty>
        )}
        {data?.items.map((entry) => (
          <DataTableRow key={entry.id}>
            <DataTableCell className="text-muted-foreground">
              <EventTime instant={entry.createdAt} />
            </DataTableCell>
            <DataTableCell className="text-muted-foreground">{entry.admin.email}</DataTableCell>
            <DataTableCell>{ACTION_LABELS[entry.action]}</DataTableCell>
            <DataTableCell className="font-bold">{subjectOf(entry)}</DataTableCell>
            <DataTableCell className="text-muted-foreground">
              <Tooltip label={detailsOf(entry)}>
                <span className="block truncate">{detailsOf(entry)}</span>
              </Tooltip>
            </DataTableCell>
          </DataTableRow>
        ))}
      </DataTable>
    </AdminShell>
  );
};
