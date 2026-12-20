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
    // Railway: 2 (CDN edge + internal proxy; it strips client-sent X-Forwarded-For). SR-AUTH-06.
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),

    API_URL: z.url({ protocol: /^https?$/ }),
    WEB_URL: z.url({ protocol: /^https?$/ }),
    // Production: parent domain for the session cookie, e.g. pogramy.app (SR-AUTH-07).
    COOKIE_DOMAIN: optional,

    BETTER_AUTH_SECRET: z.string().min(32),

    RESEND_API_KEY: optional,
    // e.g. "Pogramy <no-reply@mail.pogramy.app>"; the domain must be verified in Resend.
    EMAIL_FROM: optional,
    EMAIL_REPLY_TO: optional,

    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    APPLE_CLIENT_ID: optional,
    APPLE_CLIENT_SECRET: optional,
    APPLE_APP_BUNDLE_IDENTIFIER: optional,

    // D-106: set to turn the demo account on; it is the demo account's password, used only by the API.
    DEMO_PASSWORD: optional.pipe(z.string().min(32).optional()),

    // D-108: profile photos in Cloudflare R2; required in production, a local folder in development.
    R2_ACCOUNT_ID: optional,
    R2_ACCESS_KEY_ID: optional,
    R2_SECRET_ACCESS_KEY: optional,
    R2_BUCKET: optional,
    // A bucket created with a jurisdiction (EU) has its own endpoint: <account>.eu.r2.cloudflarestorage.com.
    R2_JURISDICTION: optional.pipe(z.enum(["eu", "fedramp"]).optional()),

    // D-105: the model that checks profile descriptions; without it every description waits for the admin.
    ANTHROPIC_API_KEY: optional,
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production") {
      for (const key of ["API_URL", "WEB_URL"] as const) {
        if (!env[key].startsWith("https://")) {
          ctx.addIssue({ code: "custom", path: [key], message: "Must be https in production" });
        }
      }
      for (const key of [
        "RESEND_API_KEY",
        "EMAIL_FROM",
        "R2_ACCOUNT_ID",
        "R2_ACCESS_KEY_ID",
        "R2_SECRET_ACCESS_KEY",
        "R2_BUCKET",
      ] as const) {
        if (!env[key]) {
          ctx.addIssue({ code: "custom", path: [key], message: "Required in production" });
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

export const parseEnv = (source: NodeJS.ProcessEnv = process.env): Env => {
  const result = EnvSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
};
