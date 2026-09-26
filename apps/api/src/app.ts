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
import { requireSession } from "./graphql/require-session.js";
import { resolvers } from "./graphql/resolvers.js";
import { typeDefs } from "./graphql/type-defs.js";

interface AppOptions {
  // Tests pass a MemoryEmailSender to read the links it received.
  email?: EmailSender;
}

export async function buildApp(
  env: Env,
  db: Db,
  options: AppOptions = {},
): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      ...(env.NODE_ENV === "development" && { transport: { target: "pino-pretty" } }),
      // Never log credentials (SR-DATA-02).
      redact: ["req.headers.authorization", "req.headers.cookie", 'res.headers["set-cookie"]'],
    },
    // Trust the first TRUST_PROXY_HOPS proxies, as Fastify does for a numeric value.
    trustProxy: (_address: string, hop: number) => hop < env.TRUST_PROXY_HOPS,
  });

  const auth = createAuth(env, db, options.email ?? createEmailSender(env, app.log));

  // The web app calls the API from another origin, with the session cookie (SR-API-05).
  await app.register(cors, {
    origin: [env.WEB_URL],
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

  // Introspection and the landing page follow Apollo defaults: off when NODE_ENV=production.
  const apollo = new ApolloServer<GraphQLContext>({
    typeDefs,
    resolvers,
    plugins: [fastifyApolloDrainPlugin(app), requireSession],
  });
  await apollo.start();

  await app.register(fastifyApollo(apollo), {
    context: async (request): Promise<GraphQLContext> => {
      const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
      const player = session?.user;
      // Suspended and deleted players count as signed out, even if a session survived (SR-AUTH-11).
      const active = player && !player.suspendedAt && !player.deletedAt;
      return { db, viewerId: active ? player.id : null };
    },
  });

  app.addHook("onClose", async () => {
    await db.$disconnect();
  });

  return app;
}
