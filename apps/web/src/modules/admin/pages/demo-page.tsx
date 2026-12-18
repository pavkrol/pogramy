import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { ADMIN_PAGE_SIZE, ADMIN_PAGE_SIZES } from "@pogramy/validation";
import { usePrefetchQuery, useQuery } from "@tanstack/react-query";
import { Eye, LoaderCircle } from "lucide-react";
import { useState } from "react";

import { adminDemoVisitQuery, adminDemoVisitsQuery, type DemoVisitRow } from "@/api/admin/queries";
import { EventTime } from "@/shared/components/event-time";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { TableAction } from "@/shared/components/table-action";
import { Badge } from "@/shared/ui/badge";
import {
  DataTable,
  DataTableCell,
  DataTableEmpty,
  DataTableRow,
  Pagination,
} from "@/shared/ui/data-table";
import { ErrorState } from "@/shared/ui/error-state";

import { AdminHeader, AdminShell, AdminToolbar } from "../components/admin-shell";
import {
  describeDemoEvent,
  describeRejection,
  formatClockTime,
  formatVisitLength,
  formatVisitTitle,
} from "../lib/demo-visits";
import type { AdminSearchParams } from "../lib/search-params";

const COLUMNS = [
  {
    get label() {
      return t`Początek wizyty`;
    },
    className: "w-1/4",
  },
  {
    get label() {
      return t`Czas`;
    },
  },
  {
    get label() {
      return t`Działania`;
    },
  },
  {
    get label() {
      return t`Odrzucone`;
    },
  },
  {
    get label() {
      return "";
    },
    className: "w-20",
  },
];

const VisitDialog = ({ visit, onClose }: { visit: DemoVisitRow; onClose: () => void }) => {
  const events = useQuery(adminDemoVisitQuery(visit.id));
  return (
    <SheetDialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title={formatVisitTitle(visit.startedAt)}
    >
      {events.isPending && (
        <div className="flex justify-center py-10">
          <LoaderCircle className="size-6 animate-spin text-muted-foreground" aria-hidden />
          <span className="sr-only">
            <Trans>Wczytywanie</Trans>
          </span>
        </div>
      )}
      {events.isError && (
        <ErrorState
          message={t`Nie udało się wczytać działań.`}
          isRetrying={events.isFetching}
          onRetry={() => void events.refetch()}
          className="py-10"
        />
      )}
      {events.data?.length === 0 && (
        <p className="text-body text-muted-foreground">
          <Trans>Brak działań.</Trans>
        </p>
      )}
      {events.data && events.data.length > 0 && (
        <ol className="flex flex-col">
          {events.data.map((event) => (
            <li
              key={event.id}
              className="flex items-center gap-4 border-b border-border py-3 text-body-sm last:border-b-0"
            >
              <time
                dateTime={event.createdAt}
                className="shrink-0 text-muted-foreground tabular-nums"
              >
                {formatClockTime(event.createdAt)}
              </time>
              <span className="flex-1 font-bold">{describeDemoEvent(event)}</span>
              {event.errorCode && (
                <Badge tone="error">
                  <Trans>Odrzucone: {describeRejection(event.errorCode)}</Trans>
                </Badge>
              )}
            </li>
          ))}
        </ol>
      )}
    </SheetDialog>
  );
};

export type DemoSearch = AdminSearchParams<never>;

interface DemoPageProps {
  viewerId: string;
  params: DemoSearch;
  onParamsChange: (params: DemoSearch) => void;
}

// ADM-10, D-112: who uses the demo account and what they do there; kept 30 days.
export const DemoPage = ({ viewerId, params, onParamsChange }: DemoPageProps) => {
  const page = params.page ?? 1;
  const pageSize = params.size ?? ADMIN_PAGE_SIZE;
  const filter = { page, pageSize };
  const list = useQuery(adminDemoVisitsQuery(filter));
  const { data, isPending, isPlaceholderData } = list;
  const hasNextPage = data !== undefined && page * pageSize < data.total;
  usePrefetchQuery(adminDemoVisitsQuery({ ...filter, page: hasNextPage ? page + 1 : page }));
  const [opened, setOpened] = useState<DemoVisitRow>();

  return (
    <AdminShell isTable>
      <AdminHeader viewerId={viewerId} tab="/admin/demo" />
      <AdminToolbar />
      <DataTable
        isLoading={isPending}
        failure={
          list.isError && data === undefined
            ? {
                message: t`Nie udało się wczytać wizyt.`,
                isRetrying: list.isFetching,
                onRetry: () => void list.refetch(),
              }
            : undefined
        }
        isUpdating={isPlaceholderData}
        label={t`Wizyty na koncie demo`}
        columns={COLUMNS}
        footer={
          <Pagination
            label={t`Wizyty`}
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
            <Trans>Brak wizyt w ostatnich 30 dniach.</Trans>
          </DataTableEmpty>
        )}
        {data?.items.map((visit) => (
          <DataTableRow key={visit.id}>
            <DataTableCell className="text-muted-foreground">
              <EventTime instant={visit.startedAt} />
            </DataTableCell>
            <DataTableCell>{formatVisitLength(visit.startedAt, visit.lastEventAt)}</DataTableCell>
            <DataTableCell className="font-bold">{visit.actionCount}</DataTableCell>
            <DataTableCell
              className={
                visit.rejectedCount > 0 ? "font-bold text-error-text" : "text-muted-foreground"
              }
            >
              {visit.rejectedCount}
            </DataTableCell>
            <DataTableCell className="overflow-visible">
              <TableAction label={t`Pokaż działania`} icon={Eye} onClick={() => setOpened(visit)} />
            </DataTableCell>
          </DataTableRow>
        ))}
      </DataTable>
      {opened && <VisitDialog visit={opened} onClose={() => setOpened(undefined)} />}
    </AdminShell>
  );
};
