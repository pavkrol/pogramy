import type { Email } from "../email/email.js";

// Links point to the web app over https, so the same link opens the mobile app as a universal
// link / App Link and never carries a token in a custom-scheme URL (SR-AUTH-09).
// Copy is Polish-first; the English version comes with UI translations (tech-stack.md, "Open").

export function authLink(webUrl: string, path: string, token: string): string {
  const url = new URL(path, webUrl);
  url.searchParams.set("token", token);
  return url.toString();
}

export function magicLinkEmail(to: string, link: string): Email {
  return {
    to,
    subject: "Zaloguj się do Pogramy",
    text: `Kliknij, aby się zalogować:\n${link}\n\nLink działa 5 minut i tylko raz. Jeśli to nie Ty, zignoruj tę wiadomość.`,
  };
}

export function verificationEmail(to: string, link: string): Email {
  return {
    to,
    subject: "Potwierdź adres e-mail w Pogramy",
    text: `Kliknij, aby potwierdzić adres e-mail:\n${link}\n\nJeśli to nie Ty zakładasz konto w Pogramy, zignoruj tę wiadomość.`,
  };
}

export function resetPasswordEmail(to: string, link: string): Email {
  return {
    to,
    subject: "Ustaw nowe hasło w Pogramy",
    text: `Kliknij, aby ustawić nowe hasło:\n${link}\n\nJeśli to nie Ty, zignoruj tę wiadomość — hasło się nie zmieni.`,
  };
}
