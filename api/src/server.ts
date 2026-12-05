import Fastify from "fastify";
import cors from "@fastify/cors";
import { env } from "./config/env.js";
import { pool } from "./db/client.js";
import { healthRoutes } from "./routes/health.js";
import { authRoutes } from "./auth/routes.js";

const app = Fastify({
  logger: {
    level: env.NODE_ENV === "production" ? "info" : "debug",
    redact: ["req.headers.authorization", "req.headers.cookie"],
  },
  trustProxy: false,
});

await app.register(cors, {
  origin: env.APP_ORIGIN,
  credentials: true,
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
});

await app.register(authRoutes);
await app.register(healthRoutes, { prefix: "/api/v1" });

app.addHook("onClose", async () => {
  await pool.end();
});

try {
  await app.listen({ host: env.API_HOST, port: env.API_PORT });
} catch (error) {
  app.log.error(error);
  await app.close();
  process.exit(1);
}
