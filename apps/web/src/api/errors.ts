import type { FieldPath, FieldValues, UseFormReturn } from "react-hook-form";

import { GraphQLRequestError } from "./client";
import { isUnhandledFailure } from "./failures";

export const FAILURE = {
  save: "Nie udało się zapisać. Sprawdź połączenie i spróbuj ponownie.",
  saveProfile: "Nie udało się zapisać profilu. Sprawdź połączenie i spróbuj ponownie.",
  delete: "Nie udało się usunąć. Sprawdź połączenie i spróbuj ponownie.",
  loadPlayers: "Nie udało się wczytać graczy. Sprawdź połączenie i spróbuj ponownie.",
  loadPlayer: "Nie udało się wczytać profilu. Sprawdź połączenie i spróbuj ponownie.",
  sendInvitation: "Nie udało się wysłać zaproszenia. Sprawdź połączenie i spróbuj ponownie.",
};

// A screen names the business errors it explains in its own words; anything else gets the fallback.
export const failureMessage = (
  error: unknown,
  fallback: string,
  byCode: Partial<Record<string, string>> = {},
) =>
  (error instanceof GraphQLRequestError && error.code ? byCode[error.code] : undefined) ?? fallback;

// D-077: after a failed action the screen explains only the errors with a code; network and server
// failures already show in the shared toast, so this returns nothing for them.
export const inlineFailure = (
  error: unknown,
  fallback: string,
  byCode: Partial<Record<string, string>> = {},
) => (isUnhandledFailure(error) ? undefined : failureMessage(error, fallback, byCode));

// A missing or malformed id, or a player hidden by a block (D-046): the screen shows "not found".
export const isNotFound = (error: unknown) =>
  error instanceof GraphQLRequestError &&
  (error.code === "NOT_FOUND" || error.code === "VALIDATION_FAILED");

export const hasFieldErrors = (error: unknown): error is GraphQLRequestError =>
  error instanceof GraphQLRequestError && error.fields.length > 0;

// Field errors from the API land on the form fields with the same path.
export const applyFieldErrors = <T extends FieldValues>(
  form: UseFormReturn<T>,
  error: unknown,
  isField = (path: string): path is FieldPath<T> => path in form.getValues(),
) => {
  if (!hasFieldErrors(error)) {
    return false;
  }
  for (const { path, message } of error.fields) {
    if (isField(path)) {
      form.setError(path, { message });
    }
  }
  return true;
};
