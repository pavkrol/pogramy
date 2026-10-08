import { GraphQLRequestError } from "@/shared/lib/graphql";
import { AuthRequestError } from "@/shared/session/auth-request";

export type RequestFailure =
  { kind: "offline" } | { kind: "unreachable" } | { kind: "server"; status?: number };

export const classifyFailure = (error: unknown, online = navigator.onLine): RequestFailure => {
  const status =
    error instanceof AuthRequestError || error instanceof GraphQLRequestError
      ? error.status
      : undefined;
  if (status) {
    return { kind: "server", status };
  }
  // fetch() rejects with a TypeError when no response arrives.
  if (error instanceof TypeError || error instanceof AuthRequestError) {
    return online ? { kind: "unreachable" } : { kind: "offline" };
  }
  return { kind: "server" };
};
