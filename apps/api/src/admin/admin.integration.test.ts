import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  graphql,
  isSignedIn,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
} from "../../test/harness.js";
import { pairOf } from "../conversations/service.js";
import { notifyAdminsOfReports } from "./digest.js";
import { deleteOldActions } from "./log.js";

let t: TestApp;

beforeAll(async () => {
  t = await startApp();
});

afterEach(async () => {
  await resetDatabase(t.db);
});

afterAll(async () => {
  await t.app.close();
});

let adminCookie: string;
let adminId: string;
let playerCookie: string;
let playerId: string;
let clubId: string;

const onboard = async (email: string, data: Record<string, unknown> = {}) =>
  (
    await t.db.player.update({
      where: { email },
      data: { onboardedAt: new Date(), clubs: { create: [{ clubId }] }, ...data },
    })
  ).id;

const inHours = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000);

beforeEach(async () => {
  clubId = (await t.db.club.create({ data: { name: "Kortownia", city: "Gdynia" } })).id;
  adminCookie = await signInCookie(t, "admin@example.com");
  adminId = await onboard("admin@example.com", { role: "ADMIN", displayName: "Admin" });
  playerCookie = await signInCookie(t, "kuba@example.com");
  playerId = await onboard("kuba@example.com", { displayName: "Kuba" });
});

const call = async <T>(
  query: string,
  variables: Record<string, unknown> = {},
  cookie = adminCookie,
) => {
  const response = await graphql<T>(t.app, query, variables, cookie);
  return { data: response.data, code: response.errors?.[0]?.extensions.code };
};

const report = (reporterId: string, reportedId: string, data: Record<string, unknown> = {}) =>
  t.db.report.create({
    data: { reporterId, reportedId, type: "ABUSE", category: "HARASSMENT", ...data },
  });

const actions = () => t.db.adminAction.findMany({ orderBy: { createdAt: "asc" } });

describe("admin only (SR-AUTHZ-02)", () => {
  const id = "01a10d75-0000-7000-8000-000000000000";
  const operations: [string, Record<string, unknown>][] = [
    ["{ adminReports { total } }", {}],
    [`{ adminReport(id: "${id}") { id } }`, {}],
    [`{ reportConversation(id: "${id}") { body } }`, {}],
    ["{ adminPlayers { total } }", {}],
    ["{ adminClubs { total } }", {}],
    ["{ admins { grantedAt } }", {}],
    ["{ adminActions { total } }", {}],
    [`mutation { confirmReport(id: "${id}", input: { adminNote: "x" }) { id } }`, {}],
    [`mutation { rejectReport(id: "${id}", input: { adminNote: "x" }) { id } }`, {}],
    [`mutation { suspendPlayer(id: "${id}", input: { reason: SPAM }) { id } }`, {}],
    [`mutation { restorePlayer(id: "${id}") { id } }`, {}],
    [`mutation { grantAdmin(playerId: "${id}") { grantedAt } }`, {}],
    [`mutation { revokeAdmin(playerId: "${id}") }`, {}],
    ['mutation { createClub(input: { name: "A", city: "B" }) { id } }', {}],
    [`mutation { updateClub(id: "${id}", input: { name: "A", city: "B" }) { id } }`, {}],
    [`mutation { setClubActive(id: "${id}", active: false) { id } }`, {}],
  ];

  it.each(operations)("refuses a player: %s", async (query, variables) => {
    expect((await call(query, variables, playerCookie)).code).toBe("FORBIDDEN");
  });

  it("shows the alerts to admins only (D-087)", async () => {
    await report(playerId, adminId);
    const query = "{ me { adminAlerts { openReports pendingClubSuggestions } } }";
    expect(
      (await call<{ me: { adminAlerts: null } }>(query, {}, playerCookie)).data?.me.adminAlerts,
    ).toBeNull();
    expect((await call<{ me: { adminAlerts: unknown } }>(query)).data?.me.adminAlerts).toEqual({
      openReports: 1,
      pendingClubSuggestions: 0,
    });
  });
});

describe("reports (ADM-03)", () => {
  const LIST = `query ($status: ReportStatus, $search: String, $page: Int, $sortBy: ReportSortField, $sortDirection: SortDirection) {
    adminReports(status: $status, search: $search, page: $page, sortBy: $sortBy, sortDirection: $sortDirection) {
      total items { id status reported { displayName } reporter { email } }
    }
  }`;
  const CONFIRM = `mutation ($id: ID!, $input: ReportDecisionInput!) {
    confirmReport(id: $id, input: $input) { status adminNote reporterMessage resolvedBy { id } }
  }`;

  it("lists reports newest first, sorts, searches and pages by 25", async () => {
    const annaId = (
      await t.db.player.create({
        data: { email: "anna@example.com", displayName: "Anna", termsAcceptedAt: new Date() },
      })
    ).id;
    for (let index = 0; index < 26; index += 1) {
      await report(annaId, playerId, { createdAt: new Date(Date.UTC(2026, 10, 1, 0, index)) });
    }
    await report(playerId, annaId, {
      status: "REJECTED",
      adminNote: "Brak",
      resolvedAt: new Date(),
    });

    const first = await call<{ adminReports: { total: number; items: { id: string }[] } }>(LIST, {
      status: "OPEN",
    });
    expect(first.data?.adminReports.total).toBe(26);
    expect(first.data?.adminReports.items).toHaveLength(25);
    const oldest = await t.db.report.findFirstOrThrow({ orderBy: { createdAt: "asc" } });
    const ascending = await call<{ adminReports: { items: { id: string }[] } }>(LIST, {
      status: "OPEN",
      sortBy: "CREATED_AT",
      sortDirection: "ASC",
    });
    expect(ascending.data?.adminReports.items[0]?.id).toBe(oldest.id);
    expect(first.data?.adminReports.items.map((item) => item.id)).not.toContain(oldest.id);
    const second = await call<{ adminReports: { items: unknown[] } }>(LIST, {
      status: "OPEN",
      page: 2,
    });
    expect(second.data?.adminReports.items).toHaveLength(1);
    const bigger = await call<{ adminReports: { items: unknown[] } }>(
      `{ adminReports(status: OPEN, pageSize: 50) { items { id } } }`,
    );
    expect(bigger.data?.adminReports.items).toHaveLength(26);
    expect((await call(`{ adminReports(pageSize: 30) { total } }`)).code).toBe("VALIDATION_FAILED");
    expect((await call(`{ adminReports(pageSize: 500) { total } }`)).code).toBe(
      "VALIDATION_FAILED",
    );
    const found = await call<{ adminReports: { total: number } }>(LIST, { search: "ANNA@" });
    expect(found.data?.adminReports.total).toBe(27);
    const rejected = await call<{ adminReports: { total: number } }>(LIST, { status: "REJECTED" });
    expect(rejected.data?.adminReports.total).toBe(1);
  });

  it("confirms with a note, once, and logs it without touching the reported account", async () => {
    const { id } = await report(adminId, playerId);

    const confirmed = await call<{ confirmReport: unknown }>(CONFIRM, {
      id,
      input: { adminNote: "Nękanie potwierdzone", reporterMessage: " " },
    });
    expect(confirmed.data?.confirmReport).toEqual({
      status: "CONFIRMED",
      adminNote: "Nękanie potwierdzone",
      reporterMessage: null,
      resolvedBy: { id: adminId },
    });
    expect(
      (await t.db.player.findUniqueOrThrow({ where: { id: playerId } })).suspendedAt,
    ).toBeNull();
    expect(await actions()).toMatchObject([
      { action: "REPORT_CONFIRMED", adminId, targetReportId: id, targetPlayerId: playerId },
    ]);
    expect((await call(CONFIRM, { id, input: { adminNote: "Jeszcze raz" } })).code).toBe(
      "INVALID_STATE",
    );
  });

  it("requires a note", async () => {
    const { id } = await report(adminId, playerId);
    expect((await call(CONFIRM, { id, input: { adminNote: "  " } })).code).toBe(
      "VALIDATION_FAILED",
    );
  });

  it("logs every reading of the conversation copy (SR-PRIV-14)", async () => {
    const conversation = await t.db.conversation.create({
      data: { ...pairOf(adminId, playerId), lastActivityAt: new Date() },
    });
    const { id } = await report(adminId, playerId, {
      conversationId: conversation.id,
      conversationSnapshot: [
        { authorId: playerId, body: "Odpisz wreszcie", createdAt: "2026-11-02T18:00:00.000Z" },
      ],
    });

    const copy = await call<{ reportConversation: unknown[] }>(
      `query ($id: ID!) { reportConversation(id: $id) { author { displayName } body createdAt } }`,
      { id },
    );
    expect(copy.data?.reportConversation).toEqual([
      {
        author: { displayName: "Kuba" },
        body: "Odpisz wreszcie",
        createdAt: "2026-11-02T18:00:00.000Z",
      },
    ]);
    expect(await actions()).toMatchObject([
      { action: "REPORT_CONVERSATION_VIEWED", targetReportId: id },
    ]);
  });
});

describe("suspension (ADM-04)", () => {
  const SUSPEND = `mutation ($id: ID!, $input: SuspendPlayerInput!) {
    suspendPlayer(id: $id, input: $input) { status suspensionReason suspensionDetails }
  }`;

  it("cancels invitations, signs the player out, emails the reason and confirms the report", async () => {
    const game = await t.db.invitation.create({
      data: {
        inviterId: adminId,
        inviteeId: playerId,
        clubId,
        slotStart: inHours(24),
        slotEnd: inHours(25.5),
        status: "ACCEPTED",
      },
    });
    const { id: reportId } = await report(adminId, playerId);

    const suspended = await call<{ suspendPlayer: unknown }>(SUSPEND, {
      id: playerId,
      input: {
        reason: "HARASSMENT",
        details: "Wiadomości po odmowie",
        reportId,
        adminNote: "Potwierdzone",
      },
    });

    expect(suspended.data?.suspendPlayer).toEqual({
      status: "SUSPENDED",
      suspensionReason: "HARASSMENT",
      suspensionDetails: "Wiadomości po odmowie",
    });
    expect(await t.db.invitation.findUniqueOrThrow({ where: { id: game.id } })).toMatchObject({
      status: "CANCELLED",
      reason: "ACCOUNT_CLOSED",
    });
    expect(await isSignedIn(t.app, playerCookie)).toBe(false);
    expect(await t.db.session.count({ where: { playerId } })).toBe(0);
    expect(t.email.sent.at(-1)).toMatchObject({ to: "kuba@example.com" });
    expect(t.email.sent.at(-1)?.text).toContain(
      "Nękanie lub obraźliwe wiadomości — Wiadomości po odmowie",
    );
    expect(t.email.sent.at(-1)?.text).toContain("odpowiedz na tę wiadomość");
    expect((await t.db.report.findUniqueOrThrow({ where: { id: reportId } })).status).toBe(
      "CONFIRMED",
    );
    expect((await actions()).map((entry) => entry.action)).toEqual([
      "REPORT_CONFIRMED",
      "PLAYER_SUSPENDED",
    ]);
  });

  it("needs details for „Inne” and a note from a report, and never suspends an admin", async () => {
    const { id: reportId } = await report(adminId, playerId);
    expect((await call(SUSPEND, { id: playerId, input: { reason: "OTHER" } })).code).toBe(
      "VALIDATION_FAILED",
    );
    expect((await call(SUSPEND, { id: playerId, input: { reason: "SPAM", reportId } })).code).toBe(
      "VALIDATION_FAILED",
    );
    expect((await call(SUSPEND, { id: adminId, input: { reason: "SPAM" } })).code).toBe(
      "INVALID_STATE",
    );
  });

  it("restores the account and logs both", async () => {
    await call(SUSPEND, { id: playerId, input: { reason: "SPAM" } });
    const restored = await call<{ restorePlayer: { status: string } }>(
      `mutation ($id: ID!) { restorePlayer(id: $id) { status } }`,
      { id: playerId },
    );
    expect(restored.data?.restorePlayer.status).toBe("ACTIVE");
    expect((await actions()).map((entry) => entry.action)).toEqual([
      "PLAYER_SUSPENDED",
      "PLAYER_RESTORED",
    ]);
    const player = await call<{ adminPlayers: { items: { suspensionCount: number }[] } }>(
      `{ adminPlayers(search: "kuba") { items { suspensionCount } } }`,
    );
    expect(player.data?.adminPlayers.items).toEqual([{ suspensionCount: 1 }]);
  });
});

describe("admins (ADM-06)", () => {
  const GRANT = `mutation ($playerId: ID!) { grantAdmin(playerId: $playerId) { player { id } grantedBy { id } } }`;
  const REVOKE = `mutation ($playerId: ID!) { revokeAdmin(playerId: $playerId) }`;

  it("grants and revokes the role, never the own one or the last admin", async () => {
    expect((await call(REVOKE, { playerId: adminId })).code).toBe("INVALID_STATE");

    const granted = await call<{ grantAdmin: unknown }>(GRANT, { playerId });
    expect(granted.data?.grantAdmin).toEqual({
      player: { id: playerId },
      grantedBy: { id: adminId },
    });
    expect((await call(GRANT, { playerId })).code).toBe("ALREADY_ADMIN");

    const admins = await call<{ admins: { player: { id: string }; grantedBy: unknown }[] }>(
      "{ admins { player { id } grantedBy { id } } }",
    );
    expect(admins.data?.admins).toEqual([
      { player: { id: adminId }, grantedBy: null },
      { player: { id: playerId }, grantedBy: { id: adminId } },
    ]);

    expect((await call<{ revokeAdmin: boolean }>(REVOKE, { playerId })).data?.revokeAdmin).toBe(
      true,
    );
    expect((await t.db.player.findUniqueOrThrow({ where: { id: playerId } })).role).toBe("PLAYER");
  });

  it("refuses a player without onboarding, listed with their own status", async () => {
    await signInCookie(t, "kasia@example.com");
    const kasia = await t.db.player.findUniqueOrThrow({ where: { email: "kasia@example.com" } });
    expect((await call(GRANT, { playerId: kasia.id })).code).toBe("ONBOARDING_REQUIRED");

    const list = await call<{ adminPlayers: { items: { status: string }[] } }>(
      `{ adminPlayers(search: "kasia") { items { status } } }`,
    );
    expect(list.data?.adminPlayers.items).toEqual([{ status: "ONBOARDING" }]);
    const active = await call<{ adminPlayers: { total: number } }>(
      `{ adminPlayers(search: "kasia", status: ACTIVE) { total } }`,
    );
    expect(active.data?.adminPlayers.total).toBe(0);
  });

  it("never leaves the panel without an admin", async () => {
    await call(GRANT, { playerId });
    expect(
      (await call<{ revokeAdmin: boolean }>(REVOKE, { playerId: adminId }, playerCookie)).data,
    ).toEqual({
      revokeAdmin: true,
    });
    expect((await call(REVOKE, { playerId }, playerCookie)).code).toBe("INVALID_STATE");
    expect((await call(REVOKE, { playerId }, adminCookie)).code).toBe("FORBIDDEN");
  });
});

describe("clubs (ADM-01)", () => {
  const CREATE = `mutation ($input: ClubInput!) { createClub(input: $input) { id name active playerCount } }`;
  const UPDATE = `mutation ($id: ID!, $input: ClubInput!) { updateClub(id: $id, input: $input) { address } }`;

  it("creates, edits and hides clubs, logging changed fields", async () => {
    const created = await call<{ createClub: { id: string; playerCount: number } }>(CREATE, {
      input: { name: "Padel Park", city: "Sopot", address: "" },
    });
    const id = created.data?.createClub.id ?? "";
    expect(created.data?.createClub).toMatchObject({
      name: "Padel Park",
      active: true,
      playerCount: 0,
    });

    await call(UPDATE, {
      id,
      input: { name: "Padel Park", city: "Sopot", address: "ul. 23 Marca 7" },
    });
    await call(`mutation ($id: ID!) { setClubActive(id: $id, active: false) { active } }`, { id });

    expect((await actions()).map((entry) => [entry.action, entry.details])).toEqual([
      ["CLUB_CREATED", null],
      ["CLUB_UPDATED", { changedFields: ["address"] }],
      ["CLUB_HIDDEN", null],
    ]);
    const visible = await call<{ clubs: { name: string }[] }>(
      "{ clubs { name } }",
      {},
      playerCookie,
    );
    expect(visible.data?.clubs.map((club) => club.name)).toEqual(["Kortownia"]);
  });

  it("refuses a duplicate name in the same city, whatever the case", async () => {
    expect((await call(CREATE, { input: { name: "kortownia", city: "GDYNIA" } })).code).toBe(
      "DUPLICATE_CLUB",
    );
  });
});

describe("sorting (D-087)", () => {
  it("sorts players by name and clubs by their players", async () => {
    const players = await call<{ adminPlayers: { items: { displayName: string }[] } }>(
      "{ adminPlayers(sortBy: NAME, sortDirection: ASC) { items { displayName } } }",
    );
    expect(players.data?.adminPlayers.items.map((item) => item.displayName)).toEqual([
      "Admin",
      "Kuba",
    ]);

    await t.db.club.create({ data: { name: "Arena", city: "Gdynia" } });
    const clubs = await call<{ adminClubs: { items: { name: string }[] } }>(
      "{ adminClubs(sortBy: PLAYERS, sortDirection: DESC) { items { name } } }",
    );
    expect(clubs.data?.adminClubs.items.map((item) => item.name)).toEqual(["Kortownia", "Arena"]);
    const byName = await call<{ adminClubs: { items: { name: string }[] } }>(
      "{ adminClubs { items { name } } }",
    );
    expect(byName.data?.adminClubs.items.map((item) => item.name)).toEqual(["Arena", "Kortownia"]);
  });
});

describe("audit log (ADM-07)", () => {
  it("lists entries newest first, searchable by the player", async () => {
    await call(`mutation ($id: ID!) { suspendPlayer(id: $id, input: { reason: SPAM }) { id } }`, {
      id: playerId,
    });
    const log = await call<{ adminActions: { total: number; items: unknown[] } }>(
      `{ adminActions(search: "kuba@") { total items { action admin { email } targetPlayer { email } reason } } }`,
    );
    expect(log.data?.adminActions).toEqual({
      total: 1,
      items: [
        {
          action: "PLAYER_SUSPENDED",
          admin: { email: "admin@example.com" },
          targetPlayer: { email: "kuba@example.com" },
          reason: "SPAM",
        },
      ],
    });
  });

  it("finds club changes by the club's name", async () => {
    await call(`mutation ($id: ID!) { setClubActive(id: $id, active: false) { id } }`, {
      id: clubId,
    });
    const log = await call<{ adminActions: { items: unknown[] } }>(
      `{ adminActions(search: "kortow") { items { action targetClub { name } } } }`,
    );
    expect(log.data?.adminActions.items).toEqual([
      { action: "CLUB_HIDDEN", targetClub: { name: "Kortownia" } },
    ]);
  });

  it("deletes entries older than 2 years", async () => {
    await t.db.adminAction.create({
      data: { adminId, action: "CLUB_CREATED", createdAt: new Date("2024-01-01T00:00:00Z") },
    });
    await t.db.adminAction.create({ data: { adminId, action: "CLUB_CREATED" } });
    expect(await deleteOldActions(t.db, new Date("2026-11-03T00:00:00Z"))).toBe(1);
  });
});

describe("hourly email to admins (D-087)", () => {
  it("sends a count once, without names, only when new reports came in", async () => {
    await report(playerId, adminId);
    await report(playerId, adminId);
    const before = t.email.sent.length;

    expect(await notifyAdminsOfReports(t.db, t.email, "https://pogramy.app")).toBe(2);
    expect(t.email.sent.slice(before)).toEqual([
      {
        to: "admin@example.com",
        subject: "Nowe zgłoszenia do rozpatrzenia",
        text: "W panelu admina czeka 2 nowe zgłoszenia:\nhttps://pogramy.app/admin/reports",
      },
    ]);
    expect(await notifyAdminsOfReports(t.db, t.email, "https://pogramy.app")).toBe(0);
  });
});
