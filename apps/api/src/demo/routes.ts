import type { FastifyBaseLogger, FastifyInstance } from "fastify";

import { type Auth, AUTH_BASE_PATH } from "../auth/auth.js";
import type { Db } from "../db.js";
import type { Env } from "../env.js";
import { DEMO_ACCOUNT_EMAIL } from "./constants.js";
import { recordDemoEvents } from "./events.js";

export const DEMO_SESSION_PATH = "/api/demo/session";

interface DemoRoutesOptions {
  auth: Auth;
  db: Db;
  env: Env;
}

// D-112: the new session's id starts the visit.
const recordSignIn = async (db: Db, log: FastifyBaseLogger, response: Response) => {
  try {
    const body: unknown = await response.json();
    const token =
      body !== null && typeof body === "object" && "token" in body ? body.token : undefined;
    if (typeof token !== "string") {
      return;
    }
    const session = await db.session.findUnique({ where: { token }, select: { id: true } });
    if (session) {
      recordDemoEvents(db, log, [{ visitId: session.id, kind: "SIGN_IN" }]);
    }
  } catch (error) {
    log.error(error, "demo sign-in not saved");
  }
};

// D-106: signs into the demo account with a password only the API knows.
export const demoRoutes = (app: FastifyInstance, { auth, db, env }: DemoRoutesOptions) => {
  app.post(DEMO_SESSION_PATH, async (request, reply) => {
    if (!env.DEMO_PASSWORD) {
      return reply.code(404).send();
    }
    // SR-AUTH-20: no sign-in from another site into the demo account.
    if (request.headers.origin !== env.WEB_URL) {
      return reply.code(403).send();
    }

    const response = await auth.handler(
      new Request(new URL(`${AUTH_BASE_PATH}/sign-in/email`, env.API_URL), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: env.WEB_URL,
          // The same rate-limit bucket as the player's own sign-ins (SR-AUTH-06).
          "x-forwarded-for": request.ip,
        },
        body: JSON.stringify({ email: DEMO_ACCOUNT_EMAIL, password: env.DEMO_PASSWORD }),
      }),
    );

    const cookies = response.headers.getSetCookie();
    if (cookies.length > 0) {
      void reply.header("set-cookie", cookies);
    }
    if (response.ok) {
      void recordSignIn(db, request.log, response);
    }
    return reply.code(response.ok ? 204 : response.status).send();
  });

  return Promise.resolve();
};
