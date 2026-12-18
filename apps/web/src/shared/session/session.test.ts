import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { resetSession, sessionQuery } from "./session";

const getSession = vi.hoisted(() => vi.fn());
vi.mock("./auth-client", () => ({ authClient: { getSession } }));

describe("resetSession (SR-AUTH-21)", () => {
  it("drops the previous account's data and fetches the new session", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    getSession.mockResolvedValueOnce({ data: { user: { id: "ola" } }, error: null });
    await queryClient.fetchQuery(sessionQuery);
    queryClient.setQueryData(["my-photo"], { url: "ola.webp" });
    queryClient.setQueryData(["free-together", "2026-12-18", "2026-12-27"], [{ players: 2 }]);
    queryClient.setQueryData(["verify", "magic-link", "token"], true);
    getSession.mockResolvedValue({ data: { user: { id: "demo" } }, error: null });

    await resetSession(queryClient);

    expect(queryClient.getQueryData(["my-photo"])).toBeUndefined();
    expect(queryClient.getQueryData(["free-together", "2026-12-18", "2026-12-27"])).toBeUndefined();
    expect(queryClient.getQueryData(["verify", "magic-link", "token"])).toBe(true);
    expect(queryClient.getQueryData(sessionQuery.queryKey)).toEqual({ user: { id: "demo" } });
  });
});
