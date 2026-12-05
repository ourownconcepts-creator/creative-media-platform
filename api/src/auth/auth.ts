import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { users } from "../db/schema.js";
import { authAccounts, authSessions, authVerifications } from "../db/auth-schema.js";
import { env } from "../config/env.js";
import { sendAuthEmail } from "./mailer.js";

export const auth = betterAuth({
  appName: "Creative Media",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.APP_ORIGIN],
  database: drizzleAdapter(db, {
    provider: "pg",
    transaction: true,
    schema: {
      user: users,
      session: authSessions,
      account: authAccounts,
      verification: authVerifications,
    },
  }),
  user: {
    modelName: "users",
    fields: {
      name: "displayName",
      email: "emailNormalized",
      emailVerified: "emailVerified",
      image: "image",
    },
    additionalFields: {
      accountStatus: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false,
      },
    },
  },
  session: { modelName: "auth_sessions" },
  account: { modelName: "auth_accounts" },
  verification: { modelName: "auth_verifications" },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: {
            ...user,
            email: user.email.trim().toLowerCase(),
            name: user.name.trim(),
          },
        }),
      },
      update: {
        before: async (user) => ({
          data: {
            ...user,
            ...(user.email ? { email: user.email.trim().toLowerCase() } : {}),
            updatedAt: new Date(),
          },
        }),
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: {
            ...user,
            email: user.email.trim().toLowerCase(),
            name: user.name.trim(),
          },
        }),
      },
      update: {
        before: async (user) => ({
          data: {
            ...user,
            ...(user.email ? { email: user.email.trim().toLowerCase() } : {}),
            updatedAt: new Date(),
          },
        }),
      },
    },
    session: {
      create: {
        before: async (session) => {
          const [user] = await db
            .select({ accountStatus: users.accountStatus })
            .from(users)
            .where(eq(users.id, session.userId))
            .limit(1);
          if (!user || user.accountStatus !== "active") return false;
          return { data: session };
        },
      },
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    storage: "memory",
    customRules: {
      "/sign-up/email": { window: 60, max: 5 },
      "/sign-in/email": { window: 60, max: 10 },
      "/request-password-reset": { window: 60, max: 5 },
      "/reset-password": { window: 60, max: 10 },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      void sendAuthEmail({
        to: user.email,
        subject: "Reset your Creative Media password",
        text: `Use this secure link to reset your password: ${url}\n\nIf you did not request this, ignore this email.`,
      }).catch(() => console.error("Password reset email delivery failed"));
    },
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      void sendAuthEmail({
        to: user.email,
        subject: "Verify your Creative Media email",
        text: `Verify your email address using this secure link: ${url}\n\nIf you did not create this account, ignore this email.`,
      }).catch(() => console.error("Verification email delivery failed"));
    },
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
  },
  advanced: {
    database: {
      generateId: (options) =>
        options.model === "user" || options.model === "users"
          ? false
          : crypto.randomUUID(),
    },
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
    },
  },
});
