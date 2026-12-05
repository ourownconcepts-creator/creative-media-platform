import type { FastifyInstance } from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import { eq } from "drizzle-orm";
import { auth } from "./auth.js";
import { db } from "../db/client.js";
import { users } from "../db/schema.js";
import { env } from "../config/env.js";

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.route({
    method: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    url: "/api/auth/*",
    async handler(request, reply) {
      const url = new URL(request.url, env.BETTER_AUTH_URL);
      const headers = fromNodeHeaders(request.headers);
      const method = request.method.toUpperCase();
      const bodyAllowed = method !== "GET" && method !== "HEAD" && method !== "OPTIONS";
      const webRequest = new Request(url, {
        method,
        headers,
        ...(bodyAllowed && request.body !== undefined
          ? { body: JSON.stringify(request.body) }
          : {}),
      });

      const response = await auth.handler(webRequest);
      reply.status(response.status);
      response.headers.forEach((value, key) => {
        if (key.toLowerCase() !== "set-cookie") reply.header(key, value);
      });
      const cookies = response.headers.getSetCookie?.();
      if (cookies?.length) reply.header("set-cookie", cookies);
      const responseBody = response.body ? await response.text() : null;
      return reply.send(responseBody);
    },
  });

  app.get("/api/v1/me", async (request, reply) => {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });
    if (!session) {
      return reply.code(401).send({ error: "Authentication required" });
    }

    const [user] = await db
      .select({
        id: users.id,
        displayName: users.displayName,
        email: users.emailNormalized,
        emailVerified: users.emailVerified,
        accountStatus: users.accountStatus,
      })
      .from(users)
      .where(eq(users.id, session.user.id))
      .limit(1);

    if (!user || user.accountStatus !== "active") {
      return reply.code(403).send({ error: "Account is unavailable" });
    }

    return { user, session: { expiresAt: session.session.expiresAt } };
  });
}
