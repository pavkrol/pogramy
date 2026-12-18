import { ApolloServer } from "@apollo/server";
import fastifyApollo, { fastifyApolloDrainPlugin } from "@as-integrations/fastify";
import cors from "@fastify/cors";
import { fromNodeHeaders } from "better-auth/node";
import Fastify, { type FastifyInstance } from "fastify";

import { createAuth } from "./auth/auth.js";
import { authRoutes } from "./auth/routes.js";
import type { Db } from "./db.js";
import { demoRoutes } from "./demo/routes.js";
import { createEmailSender, type EmailSender } from "./email/email.js";
import type { Env } from "./env.js";
import type { GraphQLContext } from "./graphql/context.js";
import { demoActivityLog } from "./graphql/demo-activity.js";
import { createFormatError } from "./graphql/errors.js";
import { MAX_TOKENS, operationLimits } from "./graphql/limits.js";
import { createLoaders } from "./graphql/loaders.js";
import { mutationRateLimit } from "./graphql/rate-limit.js";
import { requireSession } from "./graphql/require-session.js";
import { resolvers } from "./graphql/resolvers.js";
import { typeDefs } from "./graphql/type-defs.js";
import { serializeRequest } from "./logging.js";
import { photoRoutes } from "./photos/routes.js";
import { createStorage, type Storage } from "./storage/storage.js";

interface AppOptions {
  email?: EmailSender;
  storage?: Storage;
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

  const email = options.email ?? createEmailSender(env, app.log);
  const auth = createAuth(env, db, email);
  const storage = options.storage ?? createStorage(env);

  await app.register(cors, {
    origin: [env.WEB_URL], // SR-API-05
    credentials: true,
    methods: ["GET", "POST", "OPTIONS"],
  });

  await app.register(authRoutes, { auth, env });
  await app.register(demoRoutes, { auth, db, env });
  await app.register(photoRoutes, { auth, db, env, storage });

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
    plugins: [fastifyApolloDrainPlugin(app), requireSession, mutationRateLimit(), demoActivityLog],
    // SR-API-03
    parseOptions: { maxTokens: MAX_TOKENS },
    validationRules: [operationLimits],
    formatError: createFormatError(env.NODE_ENV === "production", app.log),
  });
  await apollo.start();

  await app.register(fastifyApollo(apollo), {
    context: async (request): Promise<GraphQLContext> => {
      const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
      const player = session?.user;
      // A surviving session of a suspended or deleted player counts as signed out (SR-AUTH-11).
      const active = player && !player.suspendedAt && !player.deletedAt;
      const viewerId = active ? player.id : null;
      return {
        db,
        viewerId,
        isDemo: active ? player.isDemo === true : false,
        demoVisitId: active && player.isDemo === true ? session.session.id : null,
        ip: request.ip,
        loaders: createLoaders(db, viewerId),
        email,
        storage,
        webUrl: env.WEB_URL,
        log: request.log,
      };
    },
  });

  app.addHook("onClose", async () => {
    await db.$disconnect();
  });

  return app;
};
