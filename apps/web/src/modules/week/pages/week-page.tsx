import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { Screen } from "@/shared/components/screen";
import { sessionQuery } from "@/shared/session/session";
import { useSignOut } from "@/shared/session/use-sign-out";
import { Button } from "@/shared/ui/button";

export const WeekPage = () => {
  const { data: session } = useQuery(sessionQuery);
  const signOut = useSignOut();
  const navigate = useNavigate();

  return (
    <Screen title="Twój tydzień">
      <p className="text-body-lg">Cześć, {session?.user.name}</p>
      <Button
        variant="secondary"
        disabled={signOut.isPending}
        onClick={() =>
          signOut.mutate(undefined, { onSuccess: () => void navigate({ to: "/sign-in" }) })
        }
      >
        Wyloguj się
      </Button>
    </Screen>
  );
};
