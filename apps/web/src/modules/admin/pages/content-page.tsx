import { plural, t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { ADMIN_PAGE_SIZE, ADMIN_PAGE_SIZES } from "@pogramy/validation";
import { usePrefetchQuery, useQuery } from "@tanstack/react-query";
import { Check, Eye, X } from "lucide-react";
import { useState } from "react";

import { useReviewDescription, useReviewPhoto } from "@/api/admin/mutations";
import { adminContentQuery, type AdminContentRow, type ContentFilter } from "@/api/admin/queries";
import { Avatar } from "@/shared/components/avatar";
import { EventTime } from "@/shared/components/event-time";
import { FilterChips } from "@/shared/components/filter-chips";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { TableAction, TableActionLink } from "@/shared/components/table-action";
import { CONTENT_CATEGORY_LABELS } from "@/shared/lib/content-categories";
import { formatEventTime } from "@/shared/lib/event-time";
import { showToast } from "@/shared/lib/toasts";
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
import { RejectDescriptionDialog } from "../components/reject-description-dialog";
import type { AdminSearchParams } from "../lib/search-params";

const filters = () =>
  [
    ["TO_REVIEW", t`Do sprawdzenia`],
    ["REJECTED_BY_MODEL", t`Odrzucone przez model`],
    ["APPROVED_BY_MODEL", t`Zatwierdzone przez model`],
  ] as const;

const columnsFor = (filter: ContentFilter) => [
  { label: t`Treść`, className: "w-1/3" },
  { label: t`Gracz`, className: "w-1/6" },
  { label: t`Ocena modelu`, className: "w-1/4" },
  { label: filter === "TO_REVIEW" ? t`Wysłane` : t`Decyzja`, className: "w-1/6" },
  { label: "", className: "w-28" },
];

const emptyText = (filter: ContentFilter) => {
  switch (filter) {
    case "TO_REVIEW": {
      return t`Brak treści do sprawdzenia.`;
    }
    case "REJECTED_BY_MODEL": {
      return t`Model nie odrzucił niczego w ostatnich 30 dniach.`;
    }
    case "APPROVED_BY_MODEL": {
      return t`Model nie zatwierdził niczego w ostatnich 30 dniach.`;
    }
  }
};

// D-105: the model's answer, its categories and reason; a photo is not checked by the model yet.
const ModelVerdict = ({ content }: { content: AdminContentRow }) => {
  if (content.kind === "PHOTO") {
    return <span className="text-muted-foreground">—</span>;
  }
  const categories = content.checkCategories.map((category) => CONTENT_CATEGORY_LABELS[category]);
  const detail =
    content.checkDecision === null
      ? content.checkAttempts > 0
        ? plural(content.checkAttempts, {
            one: "# nieudana próba",
            few: "# nieudane próby",
            other: "# nieudanych prób",
          })
        : undefined
      : [categories.join(", "), content.checkReason].filter(Boolean).join(" · ");
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="flex flex-wrap gap-1">
        {content.checkDecision === "REJECT" && (
          <Badge tone="error">
            <Trans>Odrzucony</Trans>
          </Badge>
        )}
        {content.checkDecision === "REVIEW" && (
          <Badge tone="warning">
            <Trans>Do sprawdzenia</Trans>
          </Badge>
        )}
        {content.checkDecision === "ALLOW" && (
          <Badge tone="success">
            <Trans>Zatwierdzony</Trans>
          </Badge>
        )}
        {content.checkDecision === null && (
          <Badge tone="neutral">
            <Trans>Brak odpowiedzi</Trans>
          </Badge>
        )}
        {content.reviewRequestedAt && (
          <Badge tone="info">
            <Trans>Prośba gracza</Trans>
          </Badge>
        )}
      </span>
      {detail && <span className="text-caption text-muted-foreground">{detail}</span>}
    </div>
  );
};

export type ContentSearch = AdminSearchParams<ContentFilter>;

interface ContentPageProps {
  viewerId: string;
  params: ContentSearch;
  onParamsChange: (params: ContentSearch) => void;
}

// ADM-09, D-105, D-108: photos and descriptions the admin checks, and the model's decisions.
export const ContentPage = ({ viewerId, params, onParamsChange }: ContentPageProps) => {
  const filter = params.status ?? "TO_REVIEW";
  const page = params.page ?? 1;
  const pageSize = params.size ?? ADMIN_PAGE_SIZE;
  const query = { filter, page, pageSize };
  const list = useQuery(adminContentQuery(query));
  const { data, isPending, isPlaceholderData } = list;
  const hasNextPage = data !== undefined && page * pageSize < data.total;
  usePrefetchQuery(adminContentQuery({ ...query, page: hasNextPage ? page + 1 : page }));
  const reviewPhoto = useReviewPhoto();
  const reviewDescription = useReviewDescription();
  const [previewed, setPreviewed] = useState<AdminContentRow>();
  const [rejected, setRejected] = useState<AdminContentRow>();
  const isBusy = reviewPhoto.isPending || reviewDescription.isPending;
  const columns = columnsFor(filter);

  const approve = (content: AdminContentRow) => {
    const onSuccess = () => {
      setPreviewed(undefined);
      showToast({
        tone: "success",
        title: content.kind === "PHOTO" ? t`Zdjęcie zatwierdzone` : t`Opis zatwierdzony`,
      });
    };
    if (content.kind === "PHOTO") {
      reviewPhoto.mutate({ id: content.id, decision: "approve" }, { onSuccess });
    } else {
      reviewDescription.mutate({ id: content.id }, { onSuccess });
    }
  };

  const reject = (content: AdminContentRow) => {
    if (content.kind === "DESCRIPTION") {
      setRejected(content);
      return;
    }
    reviewPhoto.mutate(
      { id: content.id, decision: "reject" },
      {
        onSuccess: () => {
          setPreviewed(undefined);
          showToast({ tone: "success", title: t`Zdjęcie odrzucone` });
        },
      },
    );
  };

  return (
    <AdminShell isTable>
      <AdminHeader viewerId={viewerId} tab="/admin/content" />
      <AdminToolbar
        filters={
          <FilterChips
            label={t`Pokaż`}
            options={filters()}
            value={filter}
            onValueChange={(value) =>
              onParamsChange({
                ...params,
                status: value === "TO_REVIEW" ? undefined : value,
                page: undefined,
              })
            }
          />
        }
      />
      <DataTable
        isLoading={isPending}
        failure={
          list.isError && data === undefined
            ? {
                message: t`Nie udało się wczytać treści.`,
                isRetrying: list.isFetching,
                onRetry: () => void list.refetch(),
              }
            : undefined
        }
        isUpdating={isPlaceholderData}
        label={t`Treści`}
        columns={columns}
        footer={
          <Pagination
            label={t`Treści`}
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
          <DataTableEmpty columns={columns.length}>{emptyText(filter)}</DataTableEmpty>
        )}
        {data?.items.map((content) => (
          <DataTableRow key={content.id}>
            <DataTableCell className="h-auto py-3 whitespace-normal">
              {content.photo ? (
                <span className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label={t`Powiększ zdjęcie: ${content.player.displayName}`}
                    className="flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => setPreviewed(content)}
                  >
                    <Avatar src={content.photo.thumbnailUrl} className="size-12" />
                  </button>
                  <span className="text-caption text-muted-foreground">
                    <Trans>Zdjęcie</Trans>
                  </span>
                </span>
              ) : (
                <p className="wrap-break-word">{content.text}</p>
              )}
            </DataTableCell>
            <DataTableCell className="font-bold">{content.player.displayName}</DataTableCell>
            <DataTableCell className="h-auto py-3 whitespace-normal">
              <ModelVerdict content={content} />
            </DataTableCell>
            <DataTableCell className="h-auto whitespace-normal text-muted-foreground">
              <EventTime
                instant={
                  filter === "TO_REVIEW"
                    ? content.createdAt
                    : (content.decidedAt ?? content.createdAt)
                }
              />
            </DataTableCell>
            <DataTableCell className="overflow-visible">
              <span className="flex">
                <TableActionLink
                  label={t`Podgląd profilu`}
                  icon={Eye}
                  to="/players/$playerId"
                  params={{ playerId: content.player.id }}
                />
                {filter !== "APPROVED_BY_MODEL" && (
                  <TableAction
                    label={t`Zatwierdź`}
                    icon={Check}
                    className="text-success-text"
                    disabled={isBusy}
                    onClick={() => approve(content)}
                  />
                )}
                {filter !== "REJECTED_BY_MODEL" && (
                  <TableAction
                    label={t`Odrzuć`}
                    icon={X}
                    className="text-error-text"
                    disabled={isBusy}
                    onClick={() => reject(content)}
                  />
                )}
              </span>
            </DataTableCell>
          </DataTableRow>
        ))}
      </DataTable>
      {previewed?.photo && (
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
                disabled={isBusy}
                onClick={() => reject(previewed)}
              >
                <X className="size-4.5" aria-hidden />
                <Trans>Odrzuć</Trans>
              </Button>
              <Button size="lg" disabled={isBusy} onClick={() => approve(previewed)}>
                <Check className="size-4.5" aria-hidden />
                <Trans>Zatwierdź</Trans>
              </Button>
            </div>
          </div>
        </SheetDialog>
      )}
      {rejected && (
        <RejectDescriptionDialog
          description={{
            id: rejected.id,
            text: rejected.text ?? "",
            playerName: rejected.player.displayName,
          }}
          onClose={() => setRejected(undefined)}
        />
      )}
    </AdminShell>
  );
};
