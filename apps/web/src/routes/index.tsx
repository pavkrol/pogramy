import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { requireSession } from "@/features/auth/guards";
import { useSignOut } from "@/features/auth/hooks";
import { sessionQuery } from "@/features/auth/session";

const Home = () => {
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

export const Route = createFileRoute("/")({
  beforeLoad: ({ context }) => requireSession(context.queryClient),
  component: Home,
});
