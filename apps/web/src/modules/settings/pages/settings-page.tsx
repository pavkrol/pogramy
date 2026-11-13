import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Fragment } from "react";

import { useSetNotificationEnabled } from "@/api/notifications/mutations";
import { type NotificationSetting, notificationSettingsQuery } from "@/api/notifications/queries";
import { AppShell } from "@/shared/components/app-shell";
import { buttonVariants } from "@/shared/ui/button";
import { Switch } from "@/shared/ui/switch";

// D-096: the emails a player can turn off, in this order; other types have no email yet.
const EMAILS: { type: NotificationSetting["type"]; label: string; description?: string }[] = [
  { type: "INVITATION_RECEIVED", label: "Zaproszenie do gry" },
  { type: "INVITATION_ANSWERED", label: "Przyjęcie zaproszenia" },
  { type: "INVITATION_CANCELLED", label: "Odwołanie gry" },
  {
    type: "INVITATION_MESSAGE",
    label: "Nowa wiadomość",
    description: "Gdy czeka nieprzeczytana od 10 minut",
  },
  {
    type: "GAME_REMINDER",
    label: "Przypomnienie przed grą",
    description: "2 godziny przed terminem",
  },
];

// ACC-08, D-052: a switch works at once, without „Zapisz”.
export const SettingsPage = ({ playerId }: { playerId: string }) => {
  const { data: settings } = useSuspenseQuery(notificationSettingsQuery(playerId));
  const setEnabled = useSetNotificationEnabled(playerId);

  return (
    <AppShell active="settings">
      <main className="flex w-full flex-col gap-5 lg:max-w-160 lg:gap-6">
        <div className="flex items-center gap-2">
          <Link
            to="/"
            aria-label="Wróć"
            className={buttonVariants({
              variant: "ghost",
              size: "icon",
              className: "-ml-2.5 lg:hidden",
            })}
          >
            <ChevronLeft className="size-6" aria-hidden />
          </Link>
          <h1 className="text-title-1">Ustawienia</h1>
        </div>
        <section aria-labelledby="settings-notifications" className="flex flex-col gap-2.5">
          <h2 id="settings-notifications" className="text-title-3">
            Powiadomienia
          </h2>
          <span className="text-eyebrow text-muted-foreground uppercase">E-mail</span>
          <div className="flex flex-col overflow-hidden rounded-lg bg-card">
            {EMAILS.map(({ type, label, description }, index) => (
              <Fragment key={type}>
                {index > 0 && <span aria-hidden className="mx-4 h-px bg-border" />}
                <label className="flex min-h-15 items-center justify-between gap-4 px-4 py-3.5">
                  <span className="flex flex-col gap-0.5">
                    <span className="text-body font-bold">{label}</span>
                    {description && (
                      <span className="text-caption text-muted-foreground">{description}</span>
                    )}
                  </span>
                  <Switch
                    checked={settings.find((setting) => setting.type === type)?.enabled ?? true}
                    onCheckedChange={(enabled) => setEnabled.mutate({ type, enabled })}
                  />
                </label>
              </Fragment>
            ))}
          </div>
        </section>
      </main>
    </AppShell>
  );
};
