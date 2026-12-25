import type { FastifyInstance, LightMyRequestResponse } from "fastify";
import { inject } from "vitest";

import { buildApp } from "../src/app.js";
import { createDb, type Db } from "../src/db.js";
import { MemoryEmailSender } from "../src/email/email.js";
import { type Env, parseEnv } from "../src/env.js";
import { MemoryStorage } from "../src/storage/storage.js";

export const WEB_URL = "http://localhost:5173";
export const PASSWORD = "correct horse battery";

export interface TestApp {
  app: FastifyInstance;
  db: Db;
  email: MemoryEmailSender;
  storage: MemoryStorage;
}

export const startApp = async (
  overrides: Partial<Record<keyof Env, string>> = {},
): Promise<TestApp> => {
  const env = parseEnv({
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    DATABASE_URL: inject("databaseUrl"),
    API_URL: "http://localhost:4000",
    WEB_URL,
    BETTER_AUTH_SECRET: "integration-test-secret-at-least-32-chars",
    ...overrides,
  });
  const db = createDb(env.DATABASE_URL);
  const email = new MemoryEmailSender();
  const storage = new MemoryStorage();
  const app = await buildApp(env, db, { email, storage });
  return { app, db, email, storage };
};

export const resetDatabase = async (db: Db): Promise<void> => {
  await db.$executeRawUnsafe(
    "TRUNCATE players, clubs, verifications, rate_limits, demo_events, photo_file_removals RESTART IDENTITY CASCADE",
  );
};

export const tokenFromLastEmail = (email: MemoryEmailSender, path: string): string => {
  const sent = email.sent.at(-1);
  const match = sent?.text.match(new RegExp(`${path}\\?token=([^\\s]+)`));
  if (!match?.[1]) {
    throw new Error(`No ${path} link in the last email`);
  }
  return decodeURIComponent(match[1]);
};

export const sessionCookie = (response: LightMyRequestResponse): string => {
  const cookie = response.cookies.find((c) => c.name.endsWith("session_token"));
  if (!cookie) {
    throw new Error("No session cookie in the response");
  }
  return `${cookie.name}=${cookie.value}`;
};

export const post = (app: FastifyInstance, url: string, payload: object, headers = {}) =>
  app.inject({
    method: "POST",
    url,
    payload,
    headers: { origin: WEB_URL, ...headers },
  });

export const signUpVerified = async (t: TestApp, email: string): Promise<void> => {
  await post(t.app, "/api/auth/sign-up/email", { email, password: PASSWORD, name: "Gracz" });
  const token = tokenFromLastEmail(t.email, "/auth/verify-email");
  await t.app.inject({ method: "GET", url: `/api/auth/verify-email?token=${token}` });
};

export const signInCookie = async (t: TestApp, email: string): Promise<string> => {
  await signUpVerified(t, email);
  return sessionCookie(await post(t.app, "/api/auth/sign-in/email", { email, password: PASSWORD }));
};

export interface GraphQLResponse<T> {
  data?: T;
  errors?: { message: string; extensions: { code: string; fields?: { path: string }[] } }[];
}

export const graphql = async <T>(
  app: FastifyInstance,
  query: string,
  variables: Record<string, unknown> = {},
  cookie?: string,
): Promise<GraphQLResponse<T>> => {
  const response = await app.inject({
    method: "POST",
    url: "/graphql",
    headers: cookie ? { cookie } : {},
    payload: { query, variables },
  });
  return response.json<GraphQLResponse<T>>();
};

export const isSignedIn = async (app: FastifyInstance, cookie: string): Promise<boolean> => {
  const body = await graphql<{ me: { id: string } }>(app, "{ me { id } }", {}, cookie);
  return Boolean(body.data?.me.id);
};
