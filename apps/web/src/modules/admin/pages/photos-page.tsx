import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { ADMIN_PAGE_SIZE, ADMIN_PAGE_SIZES } from "@pogramy/validation";
import { usePrefetchQuery, useQuery } from "@tanstack/react-query";
import { Check, Eye, X } from "lucide-react";
import { useState } from "react";

import { useReviewPhoto } from "@/api/admin/mutations";
import { type AdminPhotoRow, adminPhotosQuery } from "@/api/admin/queries";
import { Avatar } from "@/shared/components/avatar";
import { EventTime } from "@/shared/components/event-time";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { TableAction, TableActionLink } from "@/shared/components/table-action";
import { formatEventTime } from "@/shared/lib/event-time";
import { showToast } from "@/shared/lib/toasts";
import { Button } from "@/shared/ui/button";
import {
  DataTable,
  DataTableCell,
  DataTableEmpty,
  DataTableRow,
  Pagination,
} from "@/shared/ui/data-table";

import { AdminHeader, AdminShell, AdminToolbar } from "../components/admin-shell";
import type { AdminSearchParams } from "../lib/search-params";

const COLUMNS = [
  {
    get label() {
      return t`Zdjęcie`;
    },
    className: "w-24",
  },
  {
    get label() {
      return t`Gracz`;
    },
    className: "w-1/3",
  },
  {
    get label() {
      return t`Wysłane`;
    },
    className: "w-1/4",
  },
  {
    get label() {
      return "";
    },
    className: "w-28",
  },
];

export type PhotosSearch = AdminSearchParams<never>;

interface PhotosPageProps {
  viewerId: string;
  params: PhotosSearch;
  onParamsChange: (params: PhotosSearch) => void;
}

// ADM-09, D-108: every new photo waits here before other players see it.
export const PhotosPage = ({ viewerId, params, onParamsChange }: PhotosPageProps) => {
  const page = params.page ?? 1;
  const pageSize = params.size ?? ADMIN_PAGE_SIZE;
  const filter = { page, pageSize };
  const list = useQuery(adminPhotosQuery(filter));
  const { data, isPending, isPlaceholderData } = list;
  const hasNextPage = data !== undefined && page * pageSize < data.total;
  usePrefetchQuery(adminPhotosQuery({ ...filter, page: hasNextPage ? page + 1 : page }));
  const review = useReviewPhoto();
  const [previewed, setPreviewed] = useState<AdminPhotoRow>();

  const decide = (id: string, decision: "approve" | "reject") =>
    review.mutate(
      { id, decision },
      {
        onSuccess: () => {
          setPreviewed(undefined);
          showToast({
            tone: "success",
            title: decision === "approve" ? t`Zdjęcie zatwierdzone` : t`Zdjęcie odrzucone`,
          });
        },
      },
    );

  return (
    <AdminShell isTable>
      <AdminHeader viewerId={viewerId} tab="/admin/photos" />
      <AdminToolbar />
      <DataTable
        isLoading={isPending}
        failure={
          list.isError && data === undefined
            ? {
                message: t`Nie udało się wczytać zdjęć.`,
                isRetrying: list.isFetching,
                onRetry: () => void list.refetch(),
              }
            : undefined
        }
        isUpdating={isPlaceholderData}
        label={t`Zdjęcia`}
        columns={COLUMNS}
        footer={
          <Pagination
            label={t`Zdjęcia`}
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
            <Trans>Brak zdjęć do sprawdzenia.</Trans>
          </DataTableEmpty>
        )}
        {data?.items.map((photo) => (
          <DataTableRow key={photo.id}>
            <DataTableCell className="h-16">
              <button
                type="button"
                aria-label={t`Powiększ zdjęcie: ${photo.player.displayName}`}
                className="flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => setPreviewed(photo)}
              >
                <Avatar src={photo.photo.thumbnailUrl} className="size-12" />
              </button>
            </DataTableCell>
            <DataTableCell className="font-bold">{photo.player.displayName}</DataTableCell>
            <DataTableCell className="text-muted-foreground">
              <EventTime instant={photo.createdAt} />
            </DataTableCell>
            <DataTableCell className="overflow-visible">
              <span className="flex">
                <TableActionLink
                  label={t`Podgląd profilu`}
                  icon={Eye}
                  to="/players/$playerId"
                  params={{ playerId: photo.player.id }}
                />
                <TableAction
                  label={t`Zatwierdź`}
                  icon={Check}
                  className="text-success-text"
                  disabled={review.isPending}
                  onClick={() => decide(photo.id, "approve")}
                />
                <TableAction
                  label={t`Odrzuć`}
                  icon={X}
                  className="text-error-text"
                  disabled={review.isPending}
                  onClick={() => decide(photo.id, "reject")}
                />
              </span>
            </DataTableCell>
          </DataTableRow>
        ))}
      </DataTable>
      {previewed && (
        <SheetDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setPreviewed(undefined);
            }
          }}
          title={previewed.player.displayName}
          description={formatEventTime(previewed.createdAt).label}
        >
          {/* Square, not round: the corners the avatar hides are checked too. */}
          <div className="flex flex-col gap-6">
            <img
              src={previewed.photo.url}
              alt={t`Zdjęcie: ${previewed.player.displayName}`}
              className="aspect-square w-full rounded-lg object-cover"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant="outline"
                size="lg"
                disabled={review.isPending}
                onClick={() => decide(previewed.id, "reject")}
              >
                <X className="size-4.5" aria-hidden />
                <Trans>Odrzuć</Trans>
              </Button>
              <Button
                size="lg"
                disabled={review.isPending}
                onClick={() => decide(previewed.id, "approve")}
              >
                <Check className="size-4.5" aria-hidden />
                <Trans>Zatwierdź</Trans>
              </Button>
            </div>
          </div>
        </SheetDialog>
      )}
    </AdminShell>
  );
};
