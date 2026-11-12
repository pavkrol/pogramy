import type { Email } from "../email/email.js";

const DAY = new Intl.DateTimeFormat("pl", {
  timeZone: "Europe/Warsaw",
  weekday: "short",
  day: "numeric",
  month: "numeric",
});
const TIME = new Intl.DateTimeFormat("pl", {
  timeZone: "Europe/Warsaw",
  hour: "numeric",
  minute: "2-digit",
});

// "wt. 17.11, 19:00–20:30", in Warsaw time.
export const slotText = (start: Date, end: Date) =>
  `${DAY.format(start)}, ${TIME.format(start)}–${TIME.format(end)}`;

export const MESSAGE_PREVIEW_LENGTH = 100;

const linkTo = (webUrl: string, path: string) => new URL(path, webUrl).toString();

interface Game {
  playerName: string;
  slot: string;
  clubName: string;
}

// SR-PRIV-05: the player, the slot and the club, nothing more.
const gameEmail = (to: string, title: string, game: Game, link: string): Email => ({
  to,
  subject: `${title}: ${game.slot}`,
  text: [
    `${title}.`,
    `Gracz: ${game.playerName}\nTermin: ${game.slot}\nKlub: ${game.clubName}`,
    link,
  ].join("\n\n"),
});

export const invitationReceivedEmail = (to: string, game: Game, webUrl: string) =>
  gameEmail(to, "Zaproszenie do gry", game, linkTo(webUrl, "/invitations"));

export const invitationAcceptedEmail = (to: string, game: Game, webUrl: string) =>
  gameEmail(to, "Zaproszenie przyjęte", game, linkTo(webUrl, "/"));

export const gameCancelledEmail = (to: string, game: Game, webUrl: string) =>
  gameEmail(to, "Gra odwołana", game, linkTo(webUrl, "/"));

export const gameReminderEmail = (to: string, game: Game, webUrl: string) =>
  gameEmail(to, "Gra za 2 godziny", game, linkTo(webUrl, "/"));

// D-047, D-096: a short preview and a link straight to the conversation.
export const newMessageEmail = (
  to: string,
  author: { id: string; displayName: string },
  body: string,
  webUrl: string,
): Email => ({
  to,
  subject: `Nowa wiadomość: ${author.displayName}`,
  text: [
    `${author.displayName}: ${
      body.length > MESSAGE_PREVIEW_LENGTH ? `${body.slice(0, MESSAGE_PREVIEW_LENGTH)}…` : body
    }`,
    `Odpowiedz: ${linkTo(webUrl, `/messages/${author.id}`)}`,
  ].join("\n\n"),
});

// D-087: the admin's message for the reporter, or the standard text.
export const reportResolvedEmail = (to: string, message: string | null): Email => ({
  to,
  subject: "Twoje zgłoszenie zostało rozpatrzone",
  text: message ?? "Rozpatrzyliśmy Twoje zgłoszenie. Dziękujemy, że dajesz nam znać.",
});
