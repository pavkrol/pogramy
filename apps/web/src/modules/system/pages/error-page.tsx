import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useQueryClient, useQueryErrorResetBoundary } from "@tanstack/react-query";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { CloudOff, LoaderCircle, RefreshCw, TriangleAlert, WifiOff } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";

import { classifyFailure } from "@/api/failures";
import { meQuery } from "@/api/me/queries";
import { AppShell } from "@/shared/components/app-shell";
import type { AppSection } from "@/shared/components/sidebar";
import { StatusIcon } from "@/shared/components/status-icon";
import { StatusScreen } from "@/shared/components/status-screen";
import { sessionQuery } from "@/shared/session/session";
import { Button } from "@/shared/ui/button";

const UNREACHABLE = {
  get title() {
    return t`Nie możemy połączyć się z serwerem`;
  },
  get description() {
    return t`Serwer chwilowo nie odpowiada. Zwykle to kwestia minuty. Spróbuj ponownie za chwilę.`;
  },
};

const SECTIONS: [string, AppSection][] = [
  ["/invitations", "invitations"],
  ["/messages", "messages"],
  ["/availability", "availability"],
  ["/search", "search"],
  ["/players", "search"],
  ["/admin", "admin"],
];

const sectionOf = (pathname: string): AppSection | undefined =>
  pathname === "/"
    ? "start"
    : SECTIONS.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`))?.[1];

// D-089: a signed-in player keeps the menu; only data already in the cache is read, nothing is fetched.
const useShellSection = () => {
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const session = queryClient.getQueryData(sessionQuery.queryKey);
  const me = session ? queryClient.getQueryData(meQuery(session.user.id).queryKey) : undefined;
  return me?.onboardingCompleted ? sectionOf(pathname) : undefined;
};

interface ShellStatusProps {
  section: AppSection;
  visual: ReactNode;
  title: string;
  description: string;
  children?: ReactNode;
  action: ReactNode;
}

const ShellStatus = ({
  section,
  visual,
  title,
  description,
  children,
  action,
}: ShellStatusProps) => (
  <AppShell active={section}>
    <main className="flex max-w-120 flex-col gap-4 pt-24 lg:pt-20">
      {visual}
      <h1 className="text-title-1">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
      {children}
      <div className="self-start">{action}</div>
    </main>
  </AppShell>
);

export const ErrorPage = ({ error }: { error: unknown }) => {
  const router = useRouter();
  const { reset } = useQueryErrorResetBoundary();
  const [isRetrying, setIsRetrying] = useState(false);
  const failure = classifyFailure(error);
  const section = useShellSection();

  // A query that threw into Suspense is reset first, so retrying refetches it instead of rethrowing.
  const retry = async () => {
    reset();
    setIsRetrying(true);
    await router.invalidate().finally(() => setIsRetrying(false));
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
    <Button size="lg" disabled={isRetrying} onClick={retry} className={section && "w-auto"}>
      {isRetrying ? (
        <>
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
          <Trans>Łączymy…</Trans>
        </>
      ) : (
        <>
          <RefreshCw className="size-5" aria-hidden />
          <Trans>Spróbuj ponownie</Trans>
        </>
      )}
    </Button>
  );
  const neutralTone = section ? "subtle" : "neutral";

  const content =
    failure.kind === "offline"
      ? {
          visual: <StatusIcon icon={WifiOff} tone={neutralTone} />,
          title: t`Brak internetu`,
          description: t`Nie masz połączenia z internetem. Sprawdź Wi-Fi albo dane komórkowe i spróbuj ponownie.`,
          children: (
            <p className="text-caption text-muted-foreground">
              <Trans>Gdy połączenie wróci, spróbujemy sami.</Trans>
            </p>
          ),
        }
      : failure.kind === "unreachable"
        ? { visual: <StatusIcon icon={CloudOff} tone={neutralTone} />, ...UNREACHABLE }
        : {
            visual: <StatusIcon icon={TriangleAlert} tone="error" />,
            title: t`Coś poszło nie tak po naszej stronie`,
            description: t`Serwer zwrócił błąd. To nie Twoja wina. Spróbuj ponownie za chwilę.`,
            children: failure.kind === "server" && failure.status !== undefined && (
              <p className="text-caption text-muted-foreground">
                <Trans>Kod błędu: {failure.status}</Trans>
              </p>
            ),
          };

  return section ? (
    <ShellStatus section={section} {...content} action={action} />
  ) : (
    <StatusScreen {...content} action={action} />
  );
};
