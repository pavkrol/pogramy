import { fromNodeHeaders } from "better-auth/node";
import type { FastifyInstance } from "fastify";

import type { Env } from "../env.js";
import { type Auth, AUTH_BASE_PATH } from "./auth.js";

interface AuthRoutesOptions {
  auth: Auth;
  env: Env;
}

// Own plugin, so the raw body parser applies only to auth routes.
export const authRoutes = (
  app: FastifyInstance,
  { auth, env }: AuthRoutesOptions,
): Promise<void> => {
  // Better Auth parses bodies itself (Sign in with Apple posts a form).
  app.removeAllContentTypeParsers();
  app.addContentTypeParser("*", { parseAs: "string" }, (_request, body, done) => {
    done(null, body);
  });

  app.route({
    method: ["GET", "POST"],
    url: `${AUTH_BASE_PATH}/*`,
    handler: async (request, reply) => {
      const headers = fromNodeHeaders(request.headers);
      // One resolved IP; a client-sent chain would share one rate-limit bucket (SR-AUTH-06).
      headers.set("x-forwarded-for", request.ip);

      const response = await auth.handler(
        new Request(new URL(request.url, env.API_URL), {
          method: request.method,
          headers,
          ...(request.method !== "GET" &&
            typeof request.body === "string" && { body: request.body }),
        }),
      );

      reply.status(response.status);
      response.headers.forEach((value, name) => {
        if (name !== "set-cookie") {
          void reply.header(name, value);
        }
      });
      const cookies = response.headers.getSetCookie();
      if (cookies.length > 0) {
        void reply.header("set-cookie", cookies);
      }
      return reply.send(response.body ? await response.text() : null);
    },
  });

  return Promise.resolve();
};
