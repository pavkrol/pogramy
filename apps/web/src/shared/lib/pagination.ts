const MAX_PAGE_BUTTONS = 9;

// The pages around the current one, at most nine buttons (D-087).
export const visiblePages = (page: number, pageCount: number) => {
  const first = Math.max(1, Math.min(page - 4, pageCount - MAX_PAGE_BUTTONS + 1));
  const last = Math.min(pageCount, first + MAX_PAGE_BUTTONS - 1);
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
};
