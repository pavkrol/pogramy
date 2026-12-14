import { t } from "@lingui/core/macro";
export type RequestFailure =
  | { kind: "offline" }
  | { kind: "unreachable" }
  | { kind: "busy" }
  | { kind: "server"; status?: number };

// SR-API-04: the general limit on any action, unlike RATE_LIMITED, which screens explain.
const TOO_MANY_REQUESTS = "TOO_MANY_REQUESTS";

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const codeOf = (error: unknown) =>
  isObject(error) && typeof error.code === "string" ? error.code : undefined;

const statusOf = (error: unknown) =>
  isObject(error) && typeof error.status === "number" && error.status > 0
    ? error.status
    : undefined;

// Request errors carry `code` and `status`; fetch() rejects with a TypeError when nothing arrives.
export const classifyFailure = (error: unknown, online = navigator.onLine): RequestFailure => {
  if (codeOf(error) === TOO_MANY_REQUESTS) {
    return { kind: "busy" };
  }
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

// D-077: a defined code or too many attempts is shown by the form; everything else by the toast.
export const isUnhandledFailure = (error: unknown) => {
  if (codeOf(error) === TOO_MANY_REQUESTS) {
    return true;
  }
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
    get title() {
      return t`Brak internetu`;
    },
    get description() {
      return t`Sprawdź Wi-Fi albo dane komórkowe i spróbuj ponownie.`;
    },
  },
  unreachable: {
    get title() {
      return t`Nie możemy połączyć się z serwerem`;
    },
    get description() {
      return t`Sprawdź połączenie i spróbuj ponownie.`;
    },
  },
  busy: {
    get title() {
      return t`Za dużo działań naraz`;
    },
    get description() {
      return t`Spróbuj ponownie za chwilę.`;
    },
  },
  server: {
    get title() {
      return t`Coś poszło nie tak po naszej stronie`;
    },
    get description() {
      return t`Spróbuj ponownie za chwilę.`;
    },
  },
};
