import type { TypedDocumentString } from "@pogramy/graphql-client";

import { env } from "@/shared/lib/env";

export interface FieldIssue {
  path: string;
  message: string;
}

export class GraphQLRequestError extends Error {
  constructor(
    readonly code: string | undefined,
    readonly status: number | undefined,
    readonly fields: FieldIssue[] = [],
  ) {
    super(code ?? "GRAPHQL_REQUEST_FAILED");
  }
}

interface GraphQLResponse<T> {
  data?: T | null;
  errors?: { extensions?: { code?: string; fields?: FieldIssue[] } }[];
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const parseBody = async <T>(response: Response): Promise<GraphQLResponse<T> | undefined> => {
  try {
    const body: unknown = await response.json();
    return isObject(body) ? body : undefined;
  } catch {
    return undefined;
  }
};

export const graphqlRequest = async <TResult, TVariables>(
  document: TypedDocumentString<TResult, TVariables>,
  variables?: TVariables,
): Promise<TResult> => {
  const response = await fetch(`${env.VITE_API_URL}/graphql`, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query: document.toString(), variables }),
  });
  const body = await parseBody<TResult>(response);
  const firstError = body?.errors?.[0];
  if (firstError) {
    const { code, fields } = firstError.extensions ?? {};
    throw new GraphQLRequestError(code, response.ok ? undefined : response.status, fields);
  }
  if (!response.ok || !body?.data) {
    throw new GraphQLRequestError(undefined, response.status);
  }
  return body.data;
};
