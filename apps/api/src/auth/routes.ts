import { fromNodeHeaders } from "better-auth/node";
import type { FastifyInstance } from "fastify";
import type { Env } from "../env.js";
import { AUTH_BASE_PATH, type Auth } from "./auth.js";

interface AuthRoutesOptions {
  auth: Auth;
  env: Env;
}

// Mounts Better Auth at /api/auth/*. Registered as its own plugin, so the raw body parser
// below applies only here.
export function authRoutes(app: FastifyInstance, { auth, env }: AuthRoutesOptions): Promise<void> {
  // Better Auth parses bodies itself; some callbacks are forms (Sign in with Apple posts one).
  app.removeAllContentTypeParsers();
  app.addContentTypeParser("*", { parseAs: "string" }, (_request, body, done) => {
    done(null, body);
  });

  app.route({
    method: ["GET", "POST"],
    url: `${AUTH_BASE_PATH}/*`,
    handler: async (request, reply) => {
      const headers = fromNodeHeaders(request.headers);
      // One trusted address: Fastify resolved it from X-Forwarded-For with TRUST_PROXY_HOPS.
      // A client-supplied chain would otherwise make Better Auth fall back to a shared
      // rate-limit bucket (SR-AUTH-06).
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
        if (name !== "set-cookie") void reply.header(name, value);
      });
      const cookies = response.headers.getSetCookie();
      if (cookies.length > 0) void reply.header("set-cookie", cookies);
      return reply.send(response.body ? await response.text() : null);
    },
  });

  return Promise.resolve();
}
