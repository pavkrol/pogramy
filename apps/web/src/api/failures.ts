export type RequestFailure =
  { kind: "offline" } | { kind: "unreachable" } | { kind: "server"; status?: number };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const codeOf = (error: unknown) =>
  isObject(error) && typeof error.code === "string" ? error.code : undefined;

const statusOf = (error: unknown) =>
  isObject(error) && typeof error.status === "number" && error.status > 0
    ? error.status
    : undefined;

// GraphQL and auth request errors carry `code` and `status`; fetch() rejects with a TypeError
// when no response arrives.
export const classifyFailure = (error: unknown, online = navigator.onLine): RequestFailure => {
  const status = statusOf(error);
  if (status) {
    return { kind: "server", status };
  }
  const hasNoResponse =
    error instanceof TypeError || (isObject(error) && "status" in error && !codeOf(error));
  if (hasNoResponse) {
    return online ? { kind: "unreachable" } : { kind: "offline" };
  }
  return { kind: "server" };
};

// D-077: a code the API defines, or too many attempts, is explained by the screen next to its form;
// everything else goes to the shared toast.
export const isUnhandledFailure = (error: unknown) => {
  if (statusOf(error) === 429) {
    return false;
  }
  const code = codeOf(error);
  return code === undefined || code === "INTERNAL_SERVER_ERROR";
};

export const FAILURE_TOASTS: Record<
  RequestFailure["kind"],
  { title: string; description: string }
> = {
  offline: {
    title: "Brak internetu",
    description: "Sprawdź Wi-Fi albo dane komórkowe i spróbuj ponownie.",
  },
  unreachable: {
    title: "Nie możemy połączyć się z serwerem",
    description: "Sprawdź połączenie i spróbuj ponownie.",
  },
  server: {
    title: "Coś poszło nie tak po naszej stronie",
    description: "Spróbuj ponownie za chwilę.",
  },
};
