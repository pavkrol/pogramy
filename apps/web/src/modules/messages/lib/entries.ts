import type { ConversationEntry } from "@/api/messages/queries";
import { formatShortDay, toWarsawTime } from "@/shared/lib/dates";
import { formatTime } from "@/shared/lib/time";

type MessageEntry = Extract<ConversationEntry, { __typename: "Message" }>;
type InvitationEntry = Extract<ConversationEntry, { __typename: "Invitation" }>;

export type TimelineItem =
  | { kind: "day"; key: string; label: string }
  | { kind: "invitation"; key: string; invitation: InvitationEntry }
  | {
      kind: "message";
      key: string;
      message: MessageEntry;
      isMine: boolean;
      // The last message of a series by one author shows the time and a flat corner.
      isLastInSeries: boolean;
      time: string;
    };

const shiftDay = (isoDate: string, days: number) => {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

// "Dziś", "Wczoraj", otherwise "Pn 26.10".
export const dayLabel = (isoDate: string, today: string) => {
  if (isoDate === today) {
    return "Dziś";
  }
  if (isoDate === shiftDay(today, -1)) {
    return "Wczoraj";
  }
  return formatShortDay(isoDate);
};

const authorOf = (entry: ConversationEntry) =>
  entry.__typename === "Message" ? entry.author.id : null;

// D-081: day separators, then messages and invitation entries in order.
export const toTimeline = (entries: ConversationEntry[], viewerId: string, now = new Date()) => {
  const today = toWarsawTime(now.toISOString()).date;
  const items: TimelineItem[] = [];
  entries.forEach((entry, index) => {
    const { date, minute } = toWarsawTime(entry.createdAt);
    const previous = entries[index - 1];
    if (!previous || toWarsawTime(previous.createdAt).date !== date) {
      items.push({ kind: "day", key: `day-${date}`, label: dayLabel(date, today) });
    }
    if (entry.__typename === "Invitation") {
      items.push({ kind: "invitation", key: entry.id, invitation: entry });
      return;
    }
    const next = entries[index + 1];
    const isLastInSeries =
      !next || authorOf(next) !== entry.author.id || toWarsawTime(next.createdAt).date !== date;
    items.push({
      kind: "message",
      key: entry.id,
      message: entry,
      isMine: entry.author.id === viewerId,
      isLastInSeries,
      time: formatTime(minute),
    });
  });
  return items;
};

// The list: "18:42" today, "Wczoraj", the weekday within a week, otherwise "23.10".
export const activityLabel = (instant: string, now = new Date()) => {
  const { date, minute } = toWarsawTime(instant);
  const today = toWarsawTime(now.toISOString()).date;
  if (date === today) {
    return formatTime(minute);
  }
  if (date === shiftDay(today, -1)) {
    return "Wczoraj";
  }
  const label = formatShortDay(date);
  return date > shiftDay(today, -7)
    ? (label.split(" ")[0] ?? label)
    : (label.split(" ")[1] ?? label);
};

// D-081: the viewer's own last message starts with „Ty:”; a deleted one has no text.
export const previewOf = (
  message: Pick<MessageEntry, "body" | "author"> | null | undefined,
  viewerId: string,
) => {
  if (!message) {
    return "";
  }
  const text = message.body ?? "Wiadomość usunięta";
  return message.author.id === viewerId ? `Ty: ${text}` : text;
};

type StatusTone = "success" | "warning" | "error" | "neutral";

// D-081: only a deliberate refusal is „Odrzucone”; automatic closures say what happened.
export const invitationStatus = (
  invitation: Pick<InvitationEntry, "status" | "reason" | "slotEnd">,
  now = new Date(),
): { label: string; tone: StatusTone } => {
  switch (invitation.status) {
    case "PENDING":
      return { label: "Czeka na odpowiedź", tone: "warning" };
    case "ACCEPTED":
      return new Date(invitation.slotEnd) <= now
        ? { label: "Rozegrane", tone: "neutral" }
        : { label: "Przyjęte", tone: "success" };
    case "DECLINED":
      return invitation.reason === "SLOT_TAKEN"
        ? { label: "Nieaktualne", tone: "neutral" }
        : { label: "Odrzucone", tone: "error" };
    case "CANCELLED":
      if (invitation.reason === "SLOT_FILLED") {
        return { label: "Skład już pełny", tone: "neutral" };
      }
      return invitation.reason === "RESCHEDULED"
        ? { label: "Zmieniony termin", tone: "neutral" }
        : { label: "Odwołane", tone: "neutral" };
    case "EXPIRED":
      return { label: "Wygasło", tone: "neutral" };
  }
};
