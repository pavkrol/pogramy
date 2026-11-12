import { formatShortDay, toWarsawTime } from "@/shared/lib/dates";
import { pluralForm } from "@/shared/lib/plural";
import { formatTime } from "@/shared/lib/time";

const WAITING = { one: "czeka", few: "czekają", many: "czeka" };
const CHANGES = { one: "zmiana", few: "zmiany", many: "zmian" };
const UNREAD = { one: "nieprzeczytana", few: "nieprzeczytane", many: "nieprzeczytanych" };
const GAMES = { one: "gra", few: "gry", many: "gier" };
const ABSENCES = { one: "nieobecność", few: "nieobecności", many: "nieobecności" };

export interface GameChange {
  status: string;
  reason?: string | null;
  slotStart: string;
}

interface StartTileInput {
  received: number;
  sent: number;
  unreadConversations: number;
  pendingRatings: number;
  // The no-shows to review, the earliest first (D-092).
  absences: { name: string; slotStart: string }[];
  // Ordered by slot; D-079.
  changes: GameChange[];
  hasAvailability: boolean;
  isWeekEmpty: boolean;
}

export type StartTile =
  | { kind: "invitations"; tone: "brand" | "warning"; lines: string[]; tab: "received" | "sent" }
  | { kind: "changes"; tone: "warning"; lines: string[]; day: string }
  | { kind: "ratings"; tone: "warning"; lines: string[] }
  | { kind: "absence"; tone: "warning"; lines: string[] }
  | { kind: "availability"; tone: "warning"; lines: string[] }
  | { kind: "messages"; tone: "brand"; lines: string[] };

const changeLabel = (change: GameChange) => {
  if (change.status === "ACCEPTED") {
    return "Przyjęte zaproszenie";
  }
  return change.reason === "SLOT_FILLED" ? "Skład już pełny" : "Odwołane";
};

// "Odwołane: cz 5.11, 19:00"
export const describeChange = (change: GameChange) => {
  const start = toWarsawTime(change.slotStart);
  return `${changeLabel(change)}: ${formatShortDay(start.date).toLowerCase()}, ${formatTime(start.minute)}`;
};

const invitationLines = (received: number, sent: number) => {
  const waiting = `${received} ${pluralForm(received, WAITING)} na Twoją odpowiedź`;
  const unanswered = `Wysłane: ${sent} bez odpowiedzi`;
  if (received > 0 && sent > 0) {
    return [`Otrzymane: ${waiting}`, unanswered];
  }
  return received > 0 ? [waiting] : [unanswered];
};

// D-085: only tiles with something to show, those asking for action first, at most four.
export const startTiles = ({
  received,
  sent,
  unreadConversations,
  pendingRatings,
  absences,
  changes,
  hasAvailability,
  isWeekEmpty,
}: StartTileInput): StartTile[] => {
  const tiles: StartTile[] = [];
  // GAME-13, D-092: first, since a dispute can be sent only for a week.
  const [firstAbsence] = absences;
  if (firstAbsence) {
    const start = toWarsawTime(firstAbsence.slotStart);
    tiles.push({
      kind: "absence",
      tone: "warning",
      lines: [
        absences.length === 1
          ? `${firstAbsence.name} · ${formatShortDay(start.date).toLowerCase()}, ${formatTime(start.minute)}`
          : `${absences.length} ${pluralForm(absences.length, ABSENCES)} do sprawdzenia`,
      ],
    });
  }
  const invitations = invitationLines(received, sent);
  if (received > 0) {
    tiles.push({ kind: "invitations", tone: "warning", lines: invitations, tab: "received" });
  }
  const [firstChange] = changes;
  if (firstChange) {
    tiles.push({
      kind: "changes",
      tone: "warning",
      lines: [
        changes.length === 1
          ? describeChange(firstChange)
          : `${changes.length} ${pluralForm(changes.length, CHANGES)} w Twoich grach`,
      ],
      day: toWarsawTime(firstChange.slotStart).date,
    });
  }
  // SYS-03, D-091
  if (pendingRatings > 0) {
    tiles.push({
      kind: "ratings",
      tone: "warning",
      lines: [
        `${pendingRatings} ${pluralForm(pendingRatings, GAMES)} ${pluralForm(pendingRatings, WAITING)} na ocenę`,
      ],
    });
  }
  // D-098: an empty week shows its own illustration with the link to „Dostępność”.
  if (!hasAvailability && !isWeekEmpty) {
    tiles.push({ kind: "availability", tone: "warning", lines: ["Nie masz ustawionych terminów"] });
  }
  if (unreadConversations > 0) {
    tiles.push({
      kind: "messages",
      tone: "brand",
      lines: [`${unreadConversations} ${pluralForm(unreadConversations, UNREAD)}`],
    });
  }
  if (received === 0 && sent > 0) {
    tiles.push({ kind: "invitations", tone: "brand", lines: invitations, tab: "sent" });
  }
  return tiles.slice(0, 4);
};
