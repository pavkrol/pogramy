import type { MessageDescriptor } from "@lingui/core";
import { msg } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";
import type { Locale } from "@pogramy/i18n";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check, ChevronLeft } from "lucide-react";
import { Fragment } from "react";

import { useSetNotificationEnabled } from "@/api/notifications/mutations";
import { type NotificationSetting, notificationSettingsQuery } from "@/api/notifications/queries";
import { AppShell } from "@/shared/components/app-shell";
import { useChangeAccountLocale, useLocale } from "@/shared/hooks/use-locale";
import { buttonVariants } from "@/shared/ui/button";
import { Switch } from "@/shared/ui/switch";

// D-096: the emails a player can turn off, in this order; other types have no email yet.
const EMAILS: {
  type: NotificationSetting["type"];
  label: MessageDescriptor;
  description?: MessageDescriptor;
}[] = [
  { type: "INVITATION_RECEIVED", label: msg`Zaproszenie do gry` },
  { type: "INVITATION_ANSWERED", label: msg`Przyjęcie zaproszenia` },
  { type: "INVITATION_CANCELLED", label: msg`Odwołanie gry` },
  {
    type: "INVITATION_MESSAGE",
    label: msg`Nowa wiadomość`,
    description: msg`Gdy czeka nieprzeczytana od 10 minut`,
  },
  {
    type: "GAME_REMINDER",
    label: msg`Przypomnienie przed grą`,
    description: msg`2 godziny przed terminem`,
  },
];

// D-104: the names stay in their own language, so anyone finds theirs.
const LANGUAGES: { locale: Locale; name: string }[] = [
  { locale: "pl", name: "Polski" },
  { locale: "en", name: "English" },
];

// ACC-08, D-052: a switch works at once, without „Zapisz”.
export const SettingsPage = ({ playerId }: { playerId: string }) => {
  const { data: settings } = useSuspenseQuery(notificationSettingsQuery(playerId));
  const setEnabled = useSetNotificationEnabled(playerId);
  const { t, i18n } = useLingui();
  const locale = useLocale();
  const changeLocale = useChangeAccountLocale();

  return (
    <AppShell active="settings">
      <main className="flex w-full flex-col gap-5 lg:max-w-160 lg:gap-6">
        <div className="flex items-center gap-2">
          <Link
            to="/"
            aria-label={t`Wróć`}
            className={buttonVariants({
              variant: "ghost",
              size: "icon",
              className: "-ml-2.5 lg:hidden",
            })}
          >
            <ChevronLeft className="size-6" aria-hidden />
          </Link>
          <h1 className="text-title-1">
            <Trans>Ustawienia</Trans>
          </h1>
        </div>
        <section aria-labelledby="settings-language" className="flex flex-col gap-2.5">
          <h2 id="settings-language" className="text-title-3">
            <Trans>Język</Trans>
          </h2>
          <div
            role="radiogroup"
            aria-labelledby="settings-language"
            className="flex flex-col overflow-hidden rounded-lg bg-card"
          >
            {LANGUAGES.map(({ locale: option, name }, index) => (
              <Fragment key={option}>
                {index > 0 && <span aria-hidden className="mx-4 h-px bg-border" />}
                <label
                  lang={option}
                  className="flex min-h-15 cursor-pointer items-center justify-between gap-4 px-4 py-3.5"
                >
                  <input
                    type="radio"
                    name="language"
                    value={option}
                    checked={locale === option}
                    onChange={() => changeLocale(option)}
                    className="sr-only"
                  />
                  <span className="text-body font-bold">{name}</span>
                  {locale === option && <Check className="size-5 text-primary" aria-hidden />}
                </label>
              </Fragment>
            ))}
          </div>
        </section>
        <section aria-labelledby="settings-notifications" className="flex flex-col gap-2.5">
          <h2 id="settings-notifications" className="text-title-3">
            <Trans>Powiadomienia</Trans>
          </h2>
          <span className="text-eyebrow text-muted-foreground uppercase">
            <Trans>E-mail</Trans>
          </span>
          <div className="flex flex-col overflow-hidden rounded-lg bg-card">
            {EMAILS.map(({ type, label, description }, index) => (
              <Fragment key={type}>
                {index > 0 && <span aria-hidden className="mx-4 h-px bg-border" />}
                <label className="flex min-h-15 items-center justify-between gap-4 px-4 py-3.5">
                  <span className="flex flex-col gap-0.5">
                    <span className="text-body font-bold">{i18n._(label)}</span>
                    {description && (
                      <span className="text-caption text-muted-foreground">
                        {i18n._(description)}
                      </span>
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
