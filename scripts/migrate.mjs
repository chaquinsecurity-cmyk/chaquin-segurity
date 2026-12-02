import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

let connectionString = process.env.DATABASE_URL?.trim() ?? "";
if (
  (connectionString.startsWith('"') && connectionString.endsWith('"')) ||
  (connectionString.startsWith("'") && connectionString.endsWith("'"))
) {
  connectionString = connectionString.slice(1, -1).trim();
}

if (!connectionString) {
  console.log("No DATABASE_URL; skipping migrations.");
  process.exit(0);
}

const dir = join(process.cwd(), "migrations");
const files = readdirSync(dir)
  .filter((file) => file.endsWith(".sql"))
  .sort();

const client = new pg.Client({ connectionString });
await client.connect();

try {
  for (const file of files) {
    const sql = readFileSync(join(dir, file), "utf8");
    await client.query(sql);
    console.log(`Applied ${file}`);
  }
} finally {
  await client.end();
}
