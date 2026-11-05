import { ADMIN_PAGE_SIZES } from "@pogramy/validation";

type Direction = "ASC" | "DESC";

// D-087: page, filter, search and sort live in the URL, so returning from a report keeps the place.
export interface AdminSearchParams<TStatus extends string, TSort extends string = never> {
  page?: number;
  q?: string;
  status?: TStatus;
  sort?: TSort;
  dir?: Direction;
  size?: number;
}

export const parseAdminSearch = <TStatus extends string, TSort extends string = never>(
  search: Record<string, unknown>,
  statuses: readonly TStatus[] = [],
  sorts: readonly TSort[] = [],
): AdminSearchParams<TStatus, TSort> => {
  const page = Number(search.page);
  return {
    page: Number.isInteger(page) && page > 1 ? page : undefined,
    q: typeof search.q === "string" && search.q.trim() ? search.q.trim().slice(0, 100) : undefined,
    status: statuses.find((value) => value === search.status),
    sort: sorts.find((value) => value === search.sort),
    dir: search.dir === "ASC" || search.dir === "DESC" ? search.dir : undefined,
    // The default size stays out of the URL.
    size: ADMIN_PAGE_SIZES.slice(1).find((size) => size === Number(search.size)),
  };
};

// A click on the sorted column flips the direction; another column starts ascending.
export const nextSort = <TSort extends string>(
  current: { key: TSort; direction: Direction },
  key: TSort,
  fallback: { key: TSort; direction: Direction },
) => {
  const next: { key: TSort; direction: Direction } =
    current.key === key
      ? { key, direction: current.direction === "ASC" ? "DESC" : "ASC" }
      : { key, direction: "ASC" };
  const isDefault = next.key === fallback.key && next.direction === fallback.direction;
  return {
    sort: isDefault ? undefined : next.key,
    dir: isDefault ? undefined : next.direction,
    page: undefined,
  };
};
