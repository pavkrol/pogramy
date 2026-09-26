import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { magicLink } from "better-auth/plugins";
import type { Db } from "../db.js";
import type { EmailSender } from "../email/email.js";
import type { Env } from "../env.js";
import { authLink, magicLinkEmail, resetPasswordEmail, verificationEmail } from "./emails.js";

export const AUTH_BASE_PATH = "/api/auth";
export const APP_SCHEME = "pogramy://";

// 10 characters, below NIST's 15 for a single-factor password (D-054, SR-AUTH-13); at least 64
// allowed and no composition rules, as NIST recommends.
export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_LENGTH = 128;

// Hardened configuration: each option cites the requirement in docs/security.md it implements.
export function createAuth(env: Env, db: Db, email: EmailSender) {
  const socialProviders = {
    ...(env.GOOGLE_CLIENT_ID &&
      env.GOOGLE_CLIENT_SECRET && {
        google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET },
      }),
    ...(env.APPLE_CLIENT_ID &&
      env.APPLE_CLIENT_SECRET && {
        apple: {
          clientId: env.APPLE_CLIENT_ID,
          clientSecret: env.APPLE_CLIENT_SECRET,
          ...(env.APPLE_APP_BUNDLE_IDENTIFIER && {
            appBundleIdentifier: env.APPLE_APP_BUNDLE_IDENTIFIER,
          }),
        },
      }),
  };

  return betterAuth({
    appName: "Pogramy",
    baseURL: env.API_URL,
    basePath: AUTH_BASE_PATH,
    secret: env.BETTER_AUTH_SECRET,
    telemetry: { enabled: false },
    database: prismaAdapter(db, { provider: "postgresql" }),

    // Exact origins only (SR-AUTH-05). The Expo plugin adds exp:// in development.
    trustedOrigins: [env.WEB_URL, APP_SCHEME],

    // Better Auth's tables mapped onto ours (schema.prisma, "Account"). Prisma generates ids.
    user: {
      modelName: "player",
      fields: { name: "displayName", image: "avatarUrl" },
      additionalFields: {
        // Every sign-up method is shown with the terms (ACC-01, SR-DATA-03).
        termsAcceptedAt: {
          type: "date",
          required: true,
          input: false,
          defaultValue: () => new Date(),
        },
        // Read by the GraphQL context: suspended and deleted players count as signed out.
        suspendedAt: { type: "date", required: false, input: false },
        deletedAt: { type: "date", required: false, input: false },
      },
    },
    account: {
      modelName: "authIdentity",
      fields: { accountId: "providerUserId", providerId: "provider", userId: "playerId" },
      encryptOAuthTokens: true, // SR-AUTH-16
      // Linking only when the email is verified on both sides: the provider's claim and ours
      // (`requireLocalEmailVerified`, on by default). No trusted providers, no different emails
      // (SR-AUTH-04).
      accountLinking: { enabled: true },
    },
    session: { modelName: "session", fields: { userId: "playerId" } },
    verification: { modelName: "verification" },
    // Stored in the database so a deploy does not reset it (SR-AUTH-06). On in production only
    // (Better Auth's default).
    rateLimit: { storage: "database", modelName: "rateLimit" },
    advanced: {
      database: { generateId: false },
      // Web: the cookie is set by api.<domain> for the parent domain (SR-AUTH-07).
      ...(env.COOKIE_DOMAIN && {
        crossSubDomainCookies: { enabled: true, domain: env.COOKIE_DOMAIN },
      }),
    },

    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true, // SR-AUTH-03
      minPasswordLength: MIN_PASSWORD_LENGTH,
      maxPasswordLength: MAX_PASSWORD_LENGTH,
      revokeSessionsOnPasswordReset: true, // SR-AUTH-12
      sendResetPassword: async ({ user, token }) => {
        await email.send(
          resetPasswordEmail(user.email, authLink(env.WEB_URL, "/auth/reset-password", token)),
        );
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, token }) => {
        await email.send(
          verificationEmail(user.email, authLink(env.WEB_URL, "/auth/verify-email", token)),
        );
      },
    },
    socialProviders,

    databaseHooks: {
      session: {
        create: {
          // Suspended and deleted accounts cannot sign in (SR-AUTH-11). The client gets a generic
          // error; the reason is not revealed.
          before: async (session) => {
            const player = await db.player.findUnique({
              where: { id: session.userId },
              select: { suspendedAt: true, deletedAt: true },
            });
            if (!player || player.suspendedAt || player.deletedAt) return false;
            return { data: session };
          },
        },
      },
    },

    // Only these two plugins (SR-AUTH-01).
    plugins: [
      magicLink({
        disableSignUp: true, // sign-in for existing accounts only (SR-AUTH-02)
        storeToken: "hashed", // SR-AUTH-10
        // The response is the same either way (SR-AUTH-15), but only existing accounts get an
        // email, so the endpoint cannot be used to send mail to arbitrary addresses.
        sendMagicLink: async ({ email: to, token }) => {
          const player = await db.player.findUnique({
            where: { email: to.toLowerCase() },
            select: { deletedAt: true, suspendedAt: true },
          });
          if (!player || player.deletedAt || player.suspendedAt) return;
          await email.send(magicLinkEmail(to, authLink(env.WEB_URL, "/auth/magic-link", token)));
        },
      }),
      expo(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
