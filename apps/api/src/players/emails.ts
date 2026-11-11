import type { Email } from "../email/email.js";

// ACC-06, ADM-05, D-093: sent to the address read before the account was anonymised.
export const accountDeletedEmail = (to: string, isByAdmin: boolean): Email => ({
  to,
  subject: "Twoje konto w Pogramy zostało usunięte",
  text: [
    "Usunęliśmy Twoje konto. Twoje dane zostały usunięte, a umówione gry odwołane.",
    isByAdmin
      ? "Jeśli uważasz, że to pomyłka, odpowiedz na tę wiadomość i napisz dlaczego."
      : "Dziękujemy za wspólne granie.",
  ].join("\n\n"),
});
