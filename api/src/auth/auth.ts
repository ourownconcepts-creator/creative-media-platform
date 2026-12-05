import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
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
        type: ["active", "suspended", "closed"],
        required: false,
        defaultValue: "active",
        input: false,
      },
    },
  },
  session: { modelName: "auth_sessions" },
  account: { modelName: "auth_accounts" },
  verification: { modelName: "auth_verifications" },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendAuthEmail({
        to: user.email,
        subject: "Reset your Creative Media password",
        text: `Use this secure link to reset your password: ${url}\n\nIf you did not request this, ignore this email.`,
      });
    },
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      await sendAuthEmail({
        to: user.email,
        subject: "Verify your Creative Media email",
        text: `Verify your email address using this secure link: ${url}\n\nIf you did not create this account, ignore this email.`,
      });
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
