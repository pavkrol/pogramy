import { z } from "zod";

const optional = z
  .string()
  .optional()
  .transform((value) => (value === "" ? undefined : value));

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    HOST: z.string().default("0.0.0.0"),
    PORT: z.coerce.number().int().positive().default(4000),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    // Number of reverse proxies in front of the API (Railway: 1). Fastify resolves the client IP
    // from X-Forwarded-For with it; rate limits key on that IP (SR-AUTH-06).
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),

    // Public URL of this API and of the web app, without a trailing slash.
    API_URL: z.url({ protocol: /^https?$/ }),
    WEB_URL: z.url({ protocol: /^https?$/ }),
    // Parent domain for the session cookie in production, e.g. "pogramy.app" (SR-AUTH-07).
    COOKIE_DOMAIN: optional,

    // Signs session cookies (SR-AUTH-17) and encrypts OAuth tokens (SR-AUTH-16).
    BETTER_AUTH_SECRET: z.string().min(32),

    // Social sign-in is enabled only when its variables are set.
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    APPLE_CLIENT_ID: optional,
    APPLE_CLIENT_SECRET: optional,
    APPLE_APP_BUNDLE_IDENTIFIER: optional,
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production") {
      for (const key of ["API_URL", "WEB_URL"] as const) {
        if (!env[key].startsWith("https://")) {
          ctx.addIssue({ code: "custom", path: [key], message: "Must be https in production" });
        }
      }
    }
    if (Boolean(env.GOOGLE_CLIENT_ID) !== Boolean(env.GOOGLE_CLIENT_SECRET)) {
      ctx.addIssue({
        code: "custom",
        path: ["GOOGLE_CLIENT_SECRET"],
        message: "Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither",
      });
    }
    if (Boolean(env.APPLE_CLIENT_ID) !== Boolean(env.APPLE_CLIENT_SECRET)) {
      ctx.addIssue({
        code: "custom",
        path: ["APPLE_CLIENT_SECRET"],
        message: "Set both APPLE_CLIENT_ID and APPLE_CLIENT_SECRET, or neither",
      });
    }
  });

export type Env = z.infer<typeof EnvSchema>;

// Fails fast at startup, listing every invalid variable.
export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = EnvSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
