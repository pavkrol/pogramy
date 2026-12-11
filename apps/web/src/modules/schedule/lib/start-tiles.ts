import { plural, t } from "@lingui/core/macro";

import { formatShortDay, toWarsawTime } from "@/shared/lib/dates";
import { formatTime } from "@/shared/lib/time";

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
    return t`Przyjęte zaproszenie`;
  }
  return change.reason === "SLOT_FILLED" ? t`Skład już pełny` : t`Odwołane`;
};

// "Odwołane: cz 5.11, 19:00"
export const describeChange = (change: GameChange) => {
  const start = toWarsawTime(change.slotStart);
  return `${changeLabel(change)}: ${formatShortDay(start.date).toLowerCase()}, ${formatTime(start.minute)}`;
};

const invitationLines = (received: number, sent: number) => {
  const waiting = plural(received, {
    one: "# czeka na Twoją odpowiedź",
    few: "# czekają na Twoją odpowiedź",
    many: "# czeka na Twoją odpowiedź",
    other: "# czeka na Twoją odpowiedź",
  });
  const unanswered = t`Wysłane: ${sent} bez odpowiedzi`;
  if (received > 0 && sent > 0) {
    return [t`Otrzymane: ${waiting}`, unanswered];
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
          : plural(absences.length, {
              one: "# nieobecność do sprawdzenia",
              few: "# nieobecności do sprawdzenia",
              many: "# nieobecności do sprawdzenia",
              other: "# nieobecności do sprawdzenia",
            }),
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
          : plural(changes.length, {
              one: "# zmiana w Twoich grach",
              few: "# zmiany w Twoich grach",
              many: "# zmian w Twoich grach",
              other: "# zmiany w Twoich grach",
            }),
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
        plural(pendingRatings, {
          one: "# gra czeka na ocenę",
          few: "# gry czekają na ocenę",
          many: "# gier czeka na ocenę",
          other: "# gry czeka na ocenę",
        }),
      ],
    });
  }
  // D-098: an empty week shows its own illustration with the link to „Dostępność”.
  if (!hasAvailability && !isWeekEmpty) {
    tiles.push({
      kind: "availability",
      tone: "warning",
      lines: [t`Nie masz ustawionych terminów`],
    });
  }
  if (unreadConversations > 0) {
    tiles.push({
      kind: "messages",
      tone: "brand",
      lines: [
        plural(unreadConversations, {
          one: "# nieprzeczytana",
          few: "# nieprzeczytane",
          many: "# nieprzeczytanych",
          other: "# nieprzeczytanej",
        }),
      ],
    });
  }
  if (received === 0 && sent > 0) {
    tiles.push({ kind: "invitations", tone: "brand", lines: invitations, tab: "sent" });
  }
  return tiles.slice(0, 4);
};
