import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { inject } from "vitest";

import { resetDatabase } from "../../test/harness.js";
import { createDb, type Db } from "../db.js";
import { toDomainError } from "./errors.js";

let db: Db;

beforeAll(() => {
  db = createDb(inject("databaseUrl"));
});
afterEach(async () => {
  await resetDatabase(db);
});
afterAll(async () => {
  await db.$disconnect();
});

const codeOf = async (action: () => Promise<unknown>) => {
  try {
    await action();
  } catch (error) {
    return toDomainError(error)?.extensions.code ?? "UNMAPPED";
  }
  throw new Error("Expected the action to fail");
};

const twoPlayersAndAClub = async () => {
  const player = (email: string) =>
    db.player.create({ data: { email, displayName: email, termsAcceptedAt: new Date() } });
  const [inviter, invitee] = [await player("a@example.com"), await player("b@example.com")];
  const club = await db.club.create({ data: { name: "Klub", city: "Gdańsk" } });
  return { inviter, invitee, club };
};

describe("database errors as ErrorCode", () => {
  it("maps two accepted overlapping invitations to SLOT_TAKEN (D-027)", async () => {
    const { inviter, invitee, club } = await twoPlayersAndAClub();
    const accepted = (start: string, end: string) =>
      db.invitation.create({
        data: {
          inviterId: inviter.id,
          inviteeId: invitee.id,
          clubId: club.id,
          slotStart: new Date(start),
          slotEnd: new Date(end),
          status: "ACCEPTED",
        },
      });
    await accepted("2030-01-01T18:00Z", "2030-01-01T19:30Z");

    expect(await codeOf(() => accepted("2030-01-01T19:00Z", "2030-01-01T20:30Z"))).toBe(
      "SLOT_TAKEN",
    );
  });

  it("maps a CHECK violation to VALIDATION_FAILED", async () => {
    const { inviter } = await twoPlayersAndAClub();
    const code = await codeOf(() =>
      db.recurringWindow.create({
        data: { playerId: inviter.id, weekday: 8, startMinute: 0, endMinute: 60 },
      }),
    );
    expect(code).toBe("VALIDATION_FAILED");
  });

  it("maps a missing record to NOT_FOUND", async () => {
    const code = await codeOf(() =>
      db.club.update({
        where: { id: "00000000-0000-7000-8000-000000000000" },
        data: { name: "x" },
      }),
    );
    expect(code).toBe("NOT_FOUND");
  });

  it("leaves other unique violations unmapped", async () => {
    await twoPlayersAndAClub();
    const code = await codeOf(() =>
      db.player.create({
        data: { email: "a@example.com", displayName: "x", termsAcceptedAt: new Date() },
      }),
    );
    expect(code).toBe("UNMAPPED");
  });
});
