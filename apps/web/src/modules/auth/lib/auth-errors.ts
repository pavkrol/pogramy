import { t } from "@lingui/core/macro";

import { isUnhandledFailure } from "@/api/failures";
import { AuthRequestError } from "@/shared/session/auth-request";

export const invalidTokenMessage = () => t`Link jest nieprawidłowy albo wygasł. Poproś o nowy.`;

const MESSAGES: Record<string, string> = {
  get INVALID_EMAIL_OR_PASSWORD() {
    return t`Nieprawidłowy e-mail lub hasło.`;
  },
  get EMAIL_NOT_VERIFIED() {
    return t`Potwierdź adres e-mail. Wysłaliśmy Ci nowy link.`;
  },
  get USER_ALREADY_EXISTS() {
    return t`Konto z tym adresem już istnieje. Zaloguj się.`;
  },
  get USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL() {
    return t`Konto z tym adresem już istnieje. Zaloguj się.`;
  },
  get PASSWORD_TOO_SHORT() {
    return t`Hasło jest za krótkie.`;
  },
  get PASSWORD_TOO_LONG() {
    return t`Hasło jest za długie.`;
  },
  get INVALID_TOKEN() {
    return invalidTokenMessage();
  },
  get TOKEN_EXPIRED() {
    return t`Link wygasł. Poproś o nowy.`;
  },
  get ACCOUNT_SUSPENDED() {
    return t`Twoje konto jest zawieszone. Szczegóły i informację o odwołaniu wysłaliśmy mailem.`;
  },
};

// D-077: network and server failures show in the shared toast, so there is no message here.
export const authErrorMessage = (error: unknown) => {
  if (isUnhandledFailure(error)) {
    return undefined;
  }
  if (!(error instanceof AuthRequestError)) {
    return t`Coś poszło nie tak. Sprawdź połączenie i spróbuj ponownie.`;
  }
  if (error.status === 429) {
    return t`Zbyt wiele prób. Odczekaj chwilę i spróbuj ponownie.`;
  }
  return (
    (error.code && MESSAGES[error.code]) ??
    t`Coś poszło nie tak. Sprawdź połączenie i spróbuj ponownie.`
  );
};
