import { createFileRoute } from "@tanstack/react-router";

import { ComingSoonPage } from "@/modules/search/pages/coming-soon-page";

const SlotSearchRoute = () => <ComingSoonPage title="Na konkretny termin" useCase="GAME-01" />;

export const Route = createFileRoute("/search/slot")({ component: SlotSearchRoute });
