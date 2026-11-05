import { createFileRoute, notFound } from "@tanstack/react-router";

import { adminReportQuery } from "@/api/admin/queries";
import { isNotFound } from "@/api/errors";
import { ReportPage } from "@/modules/admin/pages/report-page";

const ReportRoute = () => <ReportPage reportId={Route.useParams().reportId} />;

export const Route = createFileRoute("/admin/reports/$reportId")({
  loader: ({ context, params }) =>
    context.queryClient
      .ensureQueryData(adminReportQuery(params.reportId))
      .catch((error: unknown) => {
        if (isNotFound(error)) {
          throw notFound();
        }
        throw error;
      }),
  component: ReportRoute,
});
