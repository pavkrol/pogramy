import { ApolloServer } from "@apollo/server";
import fastifyApollo, { fastifyApolloDrainPlugin } from "@as-integrations/fastify";
import Fastify, { type FastifyInstance } from "fastify";
import type { Db } from "./db.js";
import type { Env } from "./env.js";
import type { GraphQLContext } from "./graphql/context.js";
import { resolvers } from "./graphql/resolvers.js";
import { typeDefs } from "./graphql/type-defs.js";

export async function buildApp(env: Env, db: Db): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      ...(env.NODE_ENV === "development" && { transport: { target: "pino-pretty" } }),
    },
  });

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
    plugins: [fastifyApolloDrainPlugin(app)],
  });
  await apollo.start();

  await app.register(fastifyApollo(apollo), {
    context: (): Promise<GraphQLContext> => Promise.resolve({ db, viewerId: null }),
  });

  app.addHook("onClose", async () => {
    await db.$disconnect();
  });

  return app;
}
