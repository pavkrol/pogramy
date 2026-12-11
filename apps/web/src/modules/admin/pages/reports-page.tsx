import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { ADMIN_PAGE_SIZE, ADMIN_PAGE_SIZES } from "@pogramy/validation";
import { usePrefetchQuery, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";

import type { ReportSortField, ReportStatus } from "@/api/admin/queries";
import { adminReportsQuery } from "@/api/admin/queries";
import { EventTime } from "@/shared/components/event-time";
import { FilterChips } from "@/shared/components/filter-chips";
import { SearchField } from "@/shared/components/search-field";
import { Badge } from "@/shared/ui/badge";
import {
  DataTable,
  DataTableCell,
  DataTableEmpty,
  DataTableRow,
  Pagination,
} from "@/shared/ui/data-table";

import { AdminHeader, AdminShell, AdminToolbar } from "../components/admin-shell";
import { REPORT_STATUS, reportReason } from "../lib/labels";
import { type AdminSearchParams, nextSort } from "../lib/search-params";

type StatusFilter = ReportStatus | "ALL";

const filters = () =>
  [
    ["OPEN", t`Otwarte`],
    ["CONFIRMED", t`Potwierdzone`],
    ["REJECTED", t`Odrzucone`],
    ["ALL", t`Wszystkie`],
  ] as const;

const COLUMNS = [
  {
    get label() {
      return t`Zgłoszony gracz`;
    },
    className: "w-1/4",
    sortKey: "REPORTED" as const,
  },
  {
    get label() {
      return t`Powód`;
    },
    className: "w-1/4",
  },
  {
    get label() {
      return t`Zgłaszający`;
    },
    className: "w-1/6",
  },
  {
    get label() {
      return t`Data`;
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
];

const DEFAULT_SORT = { key: "CREATED_AT", direction: "DESC" } as const;

export type ReportsSearch = AdminSearchParams<StatusFilter, ReportSortField>;

interface ReportsPageProps {
  viewerId: string;
  params: ReportsSearch;
  onParamsChange: (params: ReportsSearch) => void;
}

// ADM-03, D-087: open reports by default, newest first.
export const ReportsPage = ({ viewerId, params, onParamsChange }: ReportsPageProps) => {
  const navigate = useNavigate();
  const status = params.status ?? "OPEN";
  const page = params.page ?? 1;
  const pageSize = params.size ?? ADMIN_PAGE_SIZE;
  const sort = {
    key: params.sort ?? DEFAULT_SORT.key,
    direction: params.dir ?? DEFAULT_SORT.direction,
  };
  const filter = {
    pageSize,
    status: status === "ALL" ? undefined : status,
    search: params.q,
    page,
    sortBy: sort.key,
    sortDirection: sort.direction,
  };
  const list = useQuery(adminReportsQuery(filter));
  const { data, isPending, isPlaceholderData } = list;
  // D-088: the next page loads in the background, so moving to it is instant.
  const hasNextPage = data !== undefined && page * pageSize < data.total;
  usePrefetchQuery(adminReportsQuery({ ...filter, page: hasNextPage ? page + 1 : page }));

  return (
    <AdminShell isTable>
      <AdminHeader viewerId={viewerId} tab="/admin/reports" />
      <AdminToolbar
        filters={
          <FilterChips
            label={t`Status`}
            options={filters()}
            value={status}
            onValueChange={(value) =>
              onParamsChange({
                ...params,
                status: value === "OPEN" ? undefined : value,
                page: undefined,
              })
            }
          />
        }
        search={
          <SearchField
            label={t`Szukaj gracza`}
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
                message: t`Nie udało się wczytać zgłoszeń.`,
                isRetrying: list.isFetching,
                onRetry: () => void list.refetch(),
              }
            : undefined
        }
        isUpdating={isPlaceholderData}
        label={t`Zgłoszenia`}
        columns={COLUMNS}
        sort={sort}
        onSortChange={(key) => onParamsChange({ ...params, ...nextSort(sort, key, DEFAULT_SORT) })}
        footer={
          <Pagination
            label={t`Zgłoszenia`}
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
            <Trans>Brak zgłoszeń.</Trans>
          </DataTableEmpty>
        )}
        {data?.items.map((report) => (
          <DataTableRow
            key={report.id}
            onClick={() =>
              void navigate({ to: "/admin/reports/$reportId", params: { reportId: report.id } })
            }
          >
            <DataTableCell className="font-bold">
              <Link
                to="/admin/reports/$reportId"
                params={{ reportId: report.id }}
                className="outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {report.reported.displayName}
              </Link>
            </DataTableCell>
            <DataTableCell>{reportReason(report)}</DataTableCell>
            <DataTableCell className="text-muted-foreground">
              {report.reporter.displayName}
            </DataTableCell>
            <DataTableCell className="text-muted-foreground">
              <EventTime instant={report.createdAt} />
            </DataTableCell>
            <DataTableCell>
              <Badge tone={REPORT_STATUS[report.status].tone}>
                {REPORT_STATUS[report.status].label}
              </Badge>
            </DataTableCell>
          </DataTableRow>
        ))}
      </DataTable>
    </AdminShell>
  );
};
