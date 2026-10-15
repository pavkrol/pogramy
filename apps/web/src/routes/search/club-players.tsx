import { createFileRoute } from "@tanstack/react-router";

import { ComingSoonPage } from "@/modules/search/pages/coming-soon-page";

const ClubPlayersRoute = () => <ComingSoonPage title="Do regularnej gry" useCase="GAME-02" />;

export const Route = createFileRoute("/search/club-players")({ component: ClubPlayersRoute });
