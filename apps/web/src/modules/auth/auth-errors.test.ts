import { describe, expect, it } from "vitest";

import { AuthRequestError } from "@/shared/session/auth-request";

import { authErrorMessage } from "./auth-errors";

describe("authErrorMessage", () => {
  it("maps known Better Auth codes to Polish copy", () => {
    expect(authErrorMessage(new AuthRequestError("EMAIL_NOT_VERIFIED", 403))).toBe(
      "Potwierdź adres e-mail. Wysłaliśmy Ci nowy link.",
    );
  });

  it("explains rate limiting", () => {
    expect(authErrorMessage(new AuthRequestError(undefined, 429))).toMatch(/Zbyt wiele prób/);
  });

  it("never shows raw messages of unknown errors", () => {
    expect(authErrorMessage(new Error("ECONNREFUSED 127.0.0.1:4000"))).toBe(
      "Coś poszło nie tak. Sprawdź połączenie i spróbuj ponownie.",
    );
  });
});
