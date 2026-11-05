import { createFileRoute } from "@tanstack/react-router";

import { AdminsPage } from "@/modules/admin/pages/admins-page";

const AdminsRoute = () => <AdminsPage viewerId={Route.useRouteContext().viewerId} />;

export const Route = createFileRoute("/admin/admins")({ component: AdminsRoute });
