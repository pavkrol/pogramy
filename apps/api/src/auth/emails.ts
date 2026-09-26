import type { Email } from "../email/email.js";

// https links open the app as universal links; never a custom scheme with a token (SR-AUTH-09).

export const authLink = (webUrl: string, path: string, token: string): string => {
  const url = new URL(path, webUrl);
  url.searchParams.set("token", token);
  return url.toString();
};

export const magicLinkEmail = (to: string, link: string): Email => ({
  to,
  subject: "Zaloguj się do Pogramy",
  text: `Kliknij, aby się zalogować:\n${link}\n\nLink działa 5 minut i tylko raz. Jeśli to nie Ty, zignoruj tę wiadomość.`,
});

export const verificationEmail = (to: string, link: string): Email => ({
  to,
  subject: "Potwierdź adres e-mail w Pogramy",
  text: `Kliknij, aby potwierdzić adres e-mail:\n${link}\n\nJeśli to nie Ty zakładasz konto w Pogramy, zignoruj tę wiadomość.`,
});

export const resetPasswordEmail = (to: string, link: string): Email => ({
  to,
  subject: "Ustaw nowe hasło w Pogramy",
  text: `Kliknij, aby ustawić nowe hasło:\n${link}\n\nJeśli to nie Ty, zignoruj tę wiadomość — hasło się nie zmieni.`,
});
