import { ApolloServer } from "@apollo/server";
import fastifyApollo, { fastifyApolloDrainPlugin } from "@as-integrations/fastify";
import cors from "@fastify/cors";
import { fromNodeHeaders } from "better-auth/node";
import Fastify, { type FastifyInstance } from "fastify";

import { createAuth } from "./auth/auth.js";
import { authRoutes } from "./auth/routes.js";
import type { Db } from "./db.js";
import { createEmailSender, type EmailSender } from "./email/email.js";
import type { Env } from "./env.js";
import type { GraphQLContext } from "./graphql/context.js";
import { createFormatError } from "./graphql/errors.js";
import { requireSession } from "./graphql/require-session.js";
import { resolvers } from "./graphql/resolvers.js";
import { typeDefs } from "./graphql/type-defs.js";
import { serializeRequest } from "./logging.js";

interface AppOptions {
  email?: EmailSender;
}

export const buildApp = async (
  env: Env,
  db: Db,
  options: AppOptions = {},
): Promise<FastifyInstance> => {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      ...(env.NODE_ENV === "development" && { transport: { target: "pino-pretty" } }),
      // Never log credentials (SR-DATA-02).
      redact: ["req.headers.authorization", "req.headers.cookie", 'res.headers["set-cookie"]'],
      serializers: { req: serializeRequest },
    },
    // Same as a numeric trustProxy, which Fastify's types reject.
    trustProxy: (_address: string, hop: number) => hop < env.TRUST_PROXY_HOPS,
  });

  // TEMPORARY: diagnose the proxy chain for client IPs; remove after the check.
  app.addHook("onRequest", (request, _reply, done) => {
    if (!request.url.includes("ipdiag=")) {
      done();
      return;
    }
    request.log.info(
      {
        forwardedFor: request.headers["x-forwarded-for"],
        realIp: request.headers["x-real-ip"],
        socket: request.socket.remoteAddress,
        resolvedIp: request.ip,
      },
      "ip diagnostics",
    );
    done();
  });

  const auth = createAuth(env, db, options.email ?? createEmailSender(env, app.log));

  await app.register(cors, {
    origin: [env.WEB_URL], // SR-API-05
    credentials: true,
    methods: ["GET", "POST", "OPTIONS"],
  });

  await app.register(authRoutes, { auth, env });

  app.get("/health", async (_request, reply) => {
    try {
      await db.$queryRaw`SELECT 1`;
      return { status: "ok" };
    } catch (error) {
      app.log.error(error, "health check: database unreachable");
      return reply.code(503).send({ status: "unavailable" });
    }
  });

  // Apollo turns introspection off when NODE_ENV=production (SR-API-01).
  const apollo = new ApolloServer<GraphQLContext>({
    typeDefs,
    resolvers,
    plugins: [fastifyApolloDrainPlugin(app), requireSession],
    formatError: createFormatError(env.NODE_ENV === "production", app.log),
  });
  await apollo.start();

  await app.register(fastifyApollo(apollo), {
    context: async (request): Promise<GraphQLContext> => {
      const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
      const player = session?.user;
      // A surviving session of a suspended or deleted player counts as signed out (SR-AUTH-11).
      const active = player && !player.suspendedAt && !player.deletedAt;
      return { db, viewerId: active ? player.id : null };
    },
  });

  app.addHook("onClose", async () => {
    await db.$disconnect();
  });

  return app;
};
