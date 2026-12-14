import type { FastifyInstance } from "fastify";

import { type Auth, AUTH_BASE_PATH } from "../auth/auth.js";
import type { Env } from "../env.js";
import { DEMO_ACCOUNT_EMAIL } from "./constants.js";

export const DEMO_SESSION_PATH = "/api/demo/session";

interface DemoRoutesOptions {
  auth: Auth;
  env: Env;
}

// D-106: signs into the demo account with a password only the API knows.
export const demoRoutes = (app: FastifyInstance, { auth, env }: DemoRoutesOptions) => {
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
    return reply.code(response.ok ? 204 : response.status).send();
  });

  return Promise.resolve();
};
