import type { Email } from "../email/email.js";
import type { ContentCategory } from "../generated/prisma/client.js";

// D-105: the same sentences the web app shows next to rejected content.
const CATEGORY_SENTENCES: Record<ContentCategory, string> = {
  VULGAR: "Zawiera wulgarne słowa.",
  SEXUAL: "Zawiera treści o charakterze seksualnym.",
  HATE: "Wyklucza albo obraża ludzi ze względu na to, kim są.",
  HARASSMENT: "Obraża innych graczy.",
  VIOLENCE: "Zawiera groźby albo przemoc.",
  CONTACT: "Zawiera dane kontaktowe. Do kontaktu służą wiadomości w aplikacji.",
  ADVERTISING: "Zawiera reklamę.",
  OTHER: "Narusza zasady aplikacji.",
};

// A photo has no words of its own; the rest reads the same for both.
const PHOTO_SENTENCES: Record<ContentCategory, string> = {
  ...CATEGORY_SENTENCES,
  VULGAR: "Zawiera wulgarne gesty albo napisy.",
};

interface Reason {
  category: ContentCategory | null;
  message: string | null;
}

const profileLink = (webUrl: string) => new URL("/profile", webUrl).toString();

export const descriptionRejectedEmail = (to: string, reason: Reason, webUrl: string): Email => ({
  to,
  subject: "Twój opis nie został zaakceptowany",
  text: [
    reason.message ?? CATEGORY_SENTENCES[reason.category ?? "OTHER"],
    `Możesz go zmienić w profilu: ${profileLink(webUrl)}`,
  ].join("\n\n"),
});

export const descriptionApprovedEmail = (to: string): Email => ({
  to,
  subject: "Twój opis został zatwierdzony",
  text: "Po sprawdzeniu inni gracze widzą już Twój nowy opis.",
});

export const photoRejectedEmail = (to: string, reason: Reason, webUrl: string): Email => ({
  to,
  subject: "Twoje zdjęcie nie zostało zaakceptowane",
  text: [
    reason.message ?? PHOTO_SENTENCES[reason.category ?? "OTHER"],
    `Możesz wybrać inne w profilu: ${profileLink(webUrl)}`,
  ].join("\n\n"),
});

export const photoApprovedEmail = (to: string): Email => ({
  to,
  subject: "Twoje zdjęcie zostało zatwierdzone",
  text: "Po sprawdzeniu inni gracze widzą już Twoje nowe zdjęcie.",
});
