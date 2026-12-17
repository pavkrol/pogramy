import { createFileRoute } from "@tanstack/react-router";

import { parseAdminSearch } from "@/modules/admin/lib/search-params";
import { PhotosPage, type PhotosSearch } from "@/modules/admin/pages/photos-page";

const PhotosRoute = () => {
  const navigate = Route.useNavigate();
  return (
    <PhotosPage
      viewerId={Route.useRouteContext().viewerId}
      params={Route.useSearch()}
      onParamsChange={(search: PhotosSearch) => void navigate({ search, replace: true })}
    />
  );
};

export const Route = createFileRoute("/admin/photos")({
  validateSearch: (search: Record<string, unknown>): PhotosSearch => parseAdminSearch(search),
  component: PhotosRoute,
});
