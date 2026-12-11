import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { visiblePages } from "@/shared/lib/pagination";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { ErrorState } from "@/shared/ui/error-state";
import { Select } from "@/shared/ui/select";
import { Skeleton } from "@/shared/ui/skeleton";

export type SortDirection = "ASC" | "DESC";

export interface DataTableColumn<TSort extends string = string> {
  label: string;
  className?: string;
  sortKey?: TSort;
}

interface DataTableProps<TSort extends string> {
  label: string;
  columns: DataTableColumn<TSort>[];
  children: ReactNode;
  footer?: ReactNode;
  sort?: { key: TSort; direction: SortDirection };
  onSortChange?: (key: TSort) => void;
  // First load: placeholder rows; a new page, sort or filter: the current rows dim until it arrives.
  isLoading?: boolean;
  isUpdating?: boolean;
  // A first load that failed: the message replaces the rows and the pages (D-089).
  failure?: { message: string; isRetrying: boolean; onRetry: () => void };
}

const SKELETON_ROWS = 8;

const SkeletonRows = ({ columns }: { columns: number }) =>
  Array.from({ length: SKELETON_ROWS }, (_, row) => (
    <tr key={row} aria-hidden>
      {Array.from({ length: columns }, (__, column) => (
        <td key={column} className="h-11 border-b border-border px-4">
          <Skeleton className="h-3 w-3/4" />
        </td>
      ))}
    </tr>
  ));

const SortIcon = ({ direction }: { direction?: SortDirection }) => {
  if (direction === "ASC") {
    return <ArrowUp aria-hidden className="size-3.5" />;
  }
  if (direction === "DESC") {
    return <ArrowDown aria-hidden className="size-3.5" />;
  }
  return <ArrowUpDown aria-hidden className="size-3.5 opacity-60" />;
};

// Design system DataTable (D-087): rows scroll inside the card under a fixed header; pages below.
export const DataTable = <TSort extends string>({
  label,
  columns,
  children,
  footer,
  sort,
  onSortChange,
  isLoading = false,
  isUpdating = false,
  failure,
}: DataTableProps<TSort>) => (
  <div className="flex min-h-0 flex-col overflow-hidden rounded-xs bg-card shadow-card">
    <div className="min-h-0 overflow-auto">
      <table
        aria-label={label}
        aria-busy={isLoading || isUpdating}
        className="w-full table-fixed border-separate border-spacing-0"
      >
        <thead>
          <tr>
            {columns.map((column) => {
              const direction = column.sortKey === sort?.key ? sort?.direction : undefined;
              return (
                <th
                  key={column.label}
                  scope="col"
                  aria-sort={
                    direction ? (direction === "ASC" ? "ascending" : "descending") : undefined
                  }
                  className={cn(
                    "sticky top-0 z-10 border-b border-border bg-card px-4 py-2.5 text-left text-caption font-bold",
                    direction ? "text-foreground" : "text-muted-foreground",
                    column.className,
                  )}
                >
                  {column.sortKey && onSortChange ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => column.sortKey && onSortChange(column.sortKey)}
                    >
                      {column.label}
                      <SortIcon direction={direction} />
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className={cn("transition-opacity", isUpdating && "opacity-50")}>
          {isLoading && <SkeletonRows columns={columns.length} />}
          {failure && (
            <tr>
              <td colSpan={columns.length} className="px-6 py-9">
                <ErrorState
                  message={failure.message}
                  isRetrying={failure.isRetrying}
                  onRetry={failure.onRetry}
                />
              </td>
            </tr>
          )}
          {!isLoading && !failure && children}
        </tbody>
      </table>
    </div>
    {!failure && footer}
  </div>
);

export const DataTableRow = ({ className, onClick, ...props }: ComponentProps<"tr">) => (
  <tr
    className={cn(onClick && "cursor-pointer hover:bg-selected/60", className)}
    onClick={onClick}
    {...props}
  />
);

export const DataTableCell = ({ className, ...props }: ComponentProps<"td">) => (
  <td
    className={cn("h-11 truncate border-b border-border px-4 text-body-sm", className)}
    {...props}
  />
);

export const DataTableEmpty = ({ columns, children }: { columns: number; children: ReactNode }) => (
  <tr>
    <td
      colSpan={columns}
      className="border-b border-border px-4 py-8 text-center text-body-sm text-muted-foreground"
    >
      {children}
    </td>
  </tr>
);

interface PaginationProps {
  label: string;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  // D-088: 25, 50 or 100 rows; without it the size is fixed.
  pageSizes?: readonly number[];
  onPageSizeChange?: (pageSize: number) => void;
  isLoading?: boolean;
  isUpdating?: boolean;
}

export const Pagination = ({
  label,
  page,
  pageSize,
  total,
  onPageChange,
  pageSizes,
  onPageSizeChange,
  isLoading = false,
  isUpdating = false,
}: PaginationProps) => {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <nav
      aria-label={`${label}: strony`}
      className="flex shrink-0 items-center justify-between px-4 py-2"
    >
      <span className="flex items-center gap-4">
        {!isLoading && (
          <span className="text-caption text-muted-foreground">
            <Trans>
              {label}: {from}–{to} z {total}
            </Trans>
          </span>
        )}
        {pageSizes && onPageSizeChange && (
          <label className="flex items-center gap-2 text-caption text-muted-foreground">
            <Trans>Na stronę</Trans>
            <Select
              size="sm"
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
            >
              {pageSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </Select>
          </label>
        )}
        {(isLoading || isUpdating) && (
          <LoaderCircle
            role="status"
            aria-label={t`Wczytywanie`}
            className="size-4 animate-spin text-muted-foreground"
          />
        )}
      </span>
      <span className="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label={t`Poprzednia strona`}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft aria-hidden />
        </Button>
        {visiblePages(page, pageCount).map((number) => (
          <Button
            key={number}
            variant="ghost"
            size="icon"
            aria-current={number === page ? "page" : undefined}
            className={cn(
              "size-9 text-body-sm",
              number === page
                ? "bg-secondary font-extrabold hover:bg-secondary"
                : "text-muted-foreground",
            )}
            onClick={() => onPageChange(number)}
          >
            {number}
          </Button>
        ))}
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label={t`Następna strona`}
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight aria-hidden />
        </Button>
      </span>
    </nav>
  );
};
