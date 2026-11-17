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
  answerInvitation: "Nie udało się odpowiedzieć na zaproszenie. Spróbuj ponownie.",
  cancelInvitation: "Nie udało się odwołać. Spróbuj ponownie.",
  completeTeam: "Nie udało się odwołać pozostałych zaproszeń. Spróbuj ponownie.",
  sendMessage: "Nie udało się wysłać wiadomości. Spróbuj ponownie.",
  block: "Nie udało się zablokować gracza. Spróbuj ponownie.",
  unblock: "Nie udało się odblokować gracza. Spróbuj ponownie.",
  report: "Nie udało się wysłać zgłoszenia. Spróbuj ponownie.",
  rate: "Nie udało się zapisać oceny. Spróbuj ponownie.",
  dispute: "Nie udało się wysłać zgłoszenia. Spróbuj ponownie.",
  deleteAccount: "Nie udało się usunąć konta. Spróbuj ponownie.",
  relationship: "Nie udało się zapisać zmiany. Spróbuj ponownie.",
};

// A screen names the business errors it explains in its own words; anything else gets the fallback.
export const failureMessage = (
  error: unknown,
  fallback: string,
  byCode: Partial<Record<string, string>> = {},
) =>
  (error instanceof GraphQLRequestError && error.code ? byCode[error.code] : undefined) ?? fallback;

// D-077: only errors with a code get a message here; network and server failures go to the toast.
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
