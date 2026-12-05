import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to run database migrations");
}

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDirectory = resolve(projectRoot, "database", "migrations");
const pool = new Pool({ connectionString: databaseUrl, max: 1 });

async function migrate(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS platform_migrations (
        filename text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    const files = (await readdir(migrationsDirectory))
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const filename of files) {
      const applied = await client.query(
        "SELECT 1 FROM platform_migrations WHERE filename = $1",
        [filename],
      );
      if (applied.rowCount) {
        process.stdout.write(`skip ${filename} (already applied)\n`);
        continue;
      }

      const sql = await readFile(resolve(migrationsDirectory, filename), "utf8");
      process.stdout.write(`apply ${filename}\n`);
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query(
          "INSERT INTO platform_migrations (filename) VALUES ($1)",
          [filename],
        );
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
    process.stdout.write("Database migrations complete.\n");
  } finally {
    client.release();
  }
}

migrate()
  .catch((error: unknown) => {
    process.stderr.write(`Database migration failed: ${error instanceof Error ? error.message : "unknown error"}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
