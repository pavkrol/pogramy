import { describe, expect, it } from "vitest";

import type { ConversationEntry } from "@/api/messages/queries";

import { activityLabel, dayLabel, invitationStatus, previewOf, toTimeline } from "./entries";

const VIEWER = "viewer";
const KUBA = "kuba";
// Tuesday 3.11.2026, 12:00 in Warsaw (UTC+1).
const NOW = new Date("2026-11-03T11:00:00.000Z");

const message = (id: string, author: string, createdAt: string, body: string | null = id) =>
  ({ __typename: "Message", id, body, createdAt, author: { id: author } }) as const;

const invitation = (id: string, createdAt: string): ConversationEntry => ({
  __typename: "Invitation",
  id,
  status: "PENDING",
  reason: null,
  createdAt,
  slotStart: "2026-11-10T18:00:00.000Z",
  slotEnd: "2026-11-10T19:30:00.000Z",
  inviter: { id: KUBA, displayName: "Kuba" },
  club: { id: "club", name: "Gdynia Padel Club" },
});

describe("dayLabel", () => {
  it("names today and yesterday, otherwise the short day", () => {
    expect(dayLabel("2026-11-03", "2026-11-03")).toBe("Dziś");
    expect(dayLabel("2026-11-02", "2026-11-03")).toBe("Wczoraj");
    expect(dayLabel("2026-10-26", "2026-11-03")).toBe("Pn 26.10");
  });
});

describe("toTimeline (D-081)", () => {
  it("adds day separators and marks the last message of each series", () => {
    const items = toTimeline(
      [
        message("a", KUBA, "2026-11-02T17:00:00.000Z"),
        message("b", KUBA, "2026-11-02T17:01:00.000Z"),
        message("c", VIEWER, "2026-11-02T17:20:00.000Z"),
        invitation("i", "2026-11-03T08:00:00.000Z"),
        message("d", VIEWER, "2026-11-03T09:58:00.000Z"),
      ],
      VIEWER,
      NOW,
    );
    expect(
      items.map((item) =>
        item.kind === "message"
          ? [item.key, item.isMine, item.isLastInSeries, item.time]
          : [item.kind, item.kind === "day" ? item.label : item.key],
      ),
    ).toEqual([
      ["day", "Wczoraj"],
      ["a", false, false, "18:00"],
      ["b", false, true, "18:01"],
      ["c", true, true, "18:20"],
      ["day", "Dziś"],
      ["invitation", "i"],
      ["d", true, true, "10:58"],
    ]);
  });
});

describe("activityLabel", () => {
  it("shows the time today, „Wczoraj”, the weekday within a week, otherwise the date", () => {
    expect(activityLabel("2026-11-03T09:42:00.000Z", NOW)).toBe("10:42");
    expect(activityLabel("2026-11-02T09:42:00.000Z", NOW)).toBe("Wczoraj");
    expect(activityLabel("2026-10-30T09:42:00.000Z", NOW)).toBe("Pt");
    expect(activityLabel("2026-10-23T09:42:00.000Z", NOW)).toBe("23.10");
  });
});

describe("previewOf", () => {
  it("prefixes the viewer's own message and names a deleted one", () => {
    expect(previewOf(message("a", VIEWER, "2026-11-03T09:00:00.000Z", "Hej"), VIEWER)).toBe(
      "Ty: Hej",
    );
    expect(previewOf(message("a", KUBA, "2026-11-03T09:00:00.000Z", null), VIEWER)).toBe(
      "Wiadomość usunięta",
    );
  });
});

describe("invitationStatus (D-081)", () => {
  type Input = Parameters<typeof invitationStatus>[0];
  const status = (
    state: Input["status"],
    reason: Input["reason"] = null,
    slotEnd = "2026-11-10T19:30:00.000Z",
  ) => invitationStatus({ status: state, reason, slotEnd }, NOW);

  it("names every state from the viewer's point of view", () => {
    expect(status("PENDING")).toEqual({ label: "Czeka na odpowiedź", tone: "warning" });
    expect(status("ACCEPTED")).toEqual({ label: "Przyjęte", tone: "success" });
    expect(status("ACCEPTED", null, "2026-11-01T19:30:00.000Z")).toEqual({
      label: "Rozegrane",
      tone: "neutral",
    });
    expect(status("DECLINED", "BY_INVITEE")).toEqual({ label: "Odrzucone", tone: "error" });
    expect(status("DECLINED", "SLOT_TAKEN").label).toBe("Nieaktualne");
    expect(status("CANCELLED", "BY_INVITER").label).toBe("Odwołane");
    expect(status("CANCELLED", "BLOCKED").label).toBe("Odwołane");
    expect(status("CANCELLED", "SLOT_FILLED").label).toBe("Skład już pełny");
    expect(status("CANCELLED", "RESCHEDULED").label).toBe("Zmieniony termin");
    expect(status("EXPIRED")).toEqual({ label: "Wygasło", tone: "neutral" });
  });
});
