import { isUnhandledFailure } from "@/api/failures";
import { AuthRequestError } from "@/shared/session/auth-request";

export const INVALID_TOKEN_MESSAGE = "Link jest nieprawidłowy albo wygasł. Poproś o nowy.";

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Nieprawidłowy e-mail lub hasło.",
  EMAIL_NOT_VERIFIED: "Potwierdź adres e-mail. Wysłaliśmy Ci nowy link.",
  USER_ALREADY_EXISTS: "Konto z tym adresem już istnieje. Zaloguj się.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Konto z tym adresem już istnieje. Zaloguj się.",
  PASSWORD_TOO_SHORT: "Hasło jest za krótkie.",
  PASSWORD_TOO_LONG: "Hasło jest za długie.",
  INVALID_TOKEN: INVALID_TOKEN_MESSAGE,
  TOKEN_EXPIRED: "Link wygasł. Poproś o nowy.",
  ACCOUNT_SUSPENDED:
    "Twoje konto jest zawieszone. Szczegóły i informację o odwołaniu wysłaliśmy mailem.",
};

const TOO_MANY_REQUESTS = "Zbyt wiele prób. Odczekaj chwilę i spróbuj ponownie.";
const GENERIC = "Coś poszło nie tak. Sprawdź połączenie i spróbuj ponownie.";

// D-077: network and server failures show in the shared toast, so there is no message here.
export const authErrorMessage = (error: unknown) => {
  if (isUnhandledFailure(error)) {
    return undefined;
  }
  if (!(error instanceof AuthRequestError)) {
    return GENERIC;
  }
  if (error.status === 429) {
    return TOO_MANY_REQUESTS;
  }
  return (error.code && MESSAGES[error.code]) ?? GENERIC;
};
