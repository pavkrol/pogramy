import { expo } from "@better-auth/expo";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@pogramy/validation";
import { APIError, betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { magicLink } from "better-auth/plugins";

import type { Db } from "../db.js";
import type { EmailSender } from "../email/email.js";
import type { Env } from "../env.js";
import { authLink, magicLinkEmail, resetPasswordEmail, verificationEmail } from "./emails.js";

export const AUTH_BASE_PATH = "/api/auth";
export const APP_SCHEME = "pogramy://";

export const createAuth = (env: Env, db: Db, email: EmailSender) => {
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

    trustedOrigins: [env.WEB_URL, APP_SCHEME], // SR-AUTH-05

    user: {
      modelName: "player",
      fields: { name: "displayName", image: "avatarUrl" },
      additionalFields: {
        // Terms are shown with every sign-up method (SR-DATA-03).
        termsAcceptedAt: {
          type: "date",
          required: true,
          input: false,
          defaultValue: () => new Date(),
        },
        // Read by the GraphQL context (SR-AUTH-11).
        suspendedAt: { type: "date", required: false, input: false },
        deletedAt: { type: "date", required: false, input: false },
        // Read by the GraphQL context for rate limits (D-106).
        isDemo: { type: "boolean", required: false, input: false, defaultValue: false },
      },
    },
    account: {
      modelName: "authIdentity",
      fields: { accountId: "providerUserId", providerId: "provider", userId: "playerId" },
      encryptOAuthTokens: true, // SR-AUTH-16
      // Defaults require a verified email on both sides; no trusted providers (SR-AUTH-04).
      accountLinking: { enabled: true },
    },
    session: { modelName: "session", fields: { userId: "playerId" } },
    verification: { modelName: "verification" },
    rateLimit: {
      enabled: env.NODE_ENV === "production",
      storage: "database",
      modelName: "rateLimit",
    }, // SR-AUTH-06
    advanced: {
      disableOriginCheck: false, // SR-AUTH-05; Better Auth skips it when NODE_ENV=test
      database: { generateId: false },
      ...(env.COOKIE_DOMAIN && {
        crossSubDomainCookies: { enabled: true, domain: env.COOKIE_DOMAIN },
      }),
    },

    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true, // SR-AUTH-03
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      revokeSessionsOnPasswordReset: true, // SR-AUTH-12
      resetPasswordTokenExpiresIn: 60 * 60, // SR-AUTH-10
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
      expiresIn: 60 * 60 * 24, // SR-AUTH-10; the sign-up screen says 24 hours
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
          // SR-AUTH-11; after the right credentials a suspended player learns why (D-087).
          before: async (session) => {
            const player = await db.player.findUnique({
              where: { id: session.userId },
              select: { suspendedAt: true, deletedAt: true },
            });
            if (!player || player.deletedAt) {
              return false;
            }
            if (player.suspendedAt) {
              throw new APIError("FORBIDDEN", {
                code: "ACCOUNT_SUSPENDED",
                message: "The account is suspended",
              });
            }
            // SR-DATA-13: rate limiting still reads the IP from the request.
            return { data: { ...session, ipAddress: null, userAgent: null } };
          },
        },
      },
    },

    plugins: [
      // SR-AUTH-01: no others
      magicLink({
        disableSignUp: true, // SR-AUTH-02
        storeToken: "hashed", // SR-AUTH-10
        // Same response either way (SR-AUTH-15), but no email to addresses without an account.
        sendMagicLink: async ({ email: to, token }) => {
          const player = await db.player.findUnique({
            where: { email: to.toLowerCase() },
            select: { deletedAt: true, suspendedAt: true },
          });
          if (!player || player.deletedAt || player.suspendedAt) {
            return;
          }
          await email.send(magicLinkEmail(to, authLink(env.WEB_URL, "/auth/magic-link", token)));
        },
      }),
      expo(),
    ],
  });
};

export type Auth = ReturnType<typeof createAuth>;
