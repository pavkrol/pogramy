import { useRouter } from "@tanstack/react-router";
import { CloudOff, LoaderCircle, RefreshCw, TriangleAlert, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";

import { StatusIcon } from "@/shared/components/status-icon";
import { Button } from "@/shared/ui/button";

import { StatusScreen } from "../components/status-screen";
import { classifyFailure } from "../request-failure";

const UNREACHABLE = {
  title: "Nie możemy połączyć się z serwerem",
  description:
    "Serwer chwilowo nie odpowiada. Zwykle to kwestia minuty. Spróbuj ponownie za chwilę.",
};

export const ErrorPage = ({ error }: { error: unknown }) => {
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);
  const failure = classifyFailure(error);

  const retry = async () => {
    setRetrying(true);
    try {
      await router.invalidate();
    } finally {
      setRetrying(false);
    }
  };

  useEffect(() => {
    if (failure.kind !== "offline") {
      return;
    }
    const onOnline = () => void router.invalidate();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [failure.kind, router]);

  const action = (
    <Button size="lg" disabled={retrying} onClick={retry}>
      {retrying ? (
        <>
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
          Łączymy…
        </>
      ) : (
        <>
          <RefreshCw className="size-5" aria-hidden />
          Spróbuj ponownie
        </>
      )}
    </Button>
  );

  if (failure.kind === "offline") {
    return (
      <StatusScreen
        visual={<StatusIcon icon={WifiOff} tone="neutral" />}
        title="Brak internetu"
        description="Nie masz połączenia z internetem. Sprawdź Wi-Fi albo dane komórkowe i spróbuj ponownie."
        action={action}
      >
        <p className="text-caption text-muted-foreground">Gdy połączenie wróci, spróbujemy sami.</p>
      </StatusScreen>
    );
  }

  if (failure.kind === "unreachable") {
    return (
      <StatusScreen
        visual={<StatusIcon icon={CloudOff} tone="neutral" />}
        {...UNREACHABLE}
        action={action}
      />
    );
  }

  return (
    <StatusScreen
      visual={<StatusIcon icon={TriangleAlert} tone="error" />}
      title="Coś poszło nie tak po naszej stronie"
      description="Serwer zwrócił błąd. To nie Twoja wina. Spróbuj ponownie za chwilę."
      action={action}
    >
      {failure.status !== undefined && (
        <p className="text-caption text-muted-foreground">Kod błędu: {failure.status}</p>
      )}
    </StatusScreen>
  );
};
