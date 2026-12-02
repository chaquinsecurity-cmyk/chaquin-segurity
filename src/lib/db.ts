import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Pool } from "pg";

export type QueryResult<T> = {
  rows: T[];
};

export type DbClient = {
  query: <T = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ) => Promise<QueryResult<T>>;
};

type GlobalDb = typeof globalThis & {
  __chaquinDb?: Promise<DbClient>;
};

function wrapQuery(
  queryable: {
    query: (
      text: string,
      params?: unknown[],
    ) => Promise<{ rows: unknown[] }>;
  },
): DbClient {
  return {
    async query<T = Record<string, unknown>>(text: string, params?: unknown[]) {
      const result = await queryable.query(text, params);
      return { rows: result.rows as T[] };
    },
  };
}

function databaseUrl() {
  let raw = process.env.DATABASE_URL?.trim() ?? "";
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    raw = raw.slice(1, -1).trim();
  }
  return raw;
}

function applyMigrations(execSql: (sql: string) => Promise<unknown>) {
  const dir = join(process.cwd(), "migrations");
  const files = readdirSync(dir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  return files.reduce(async (previous, file) => {
    await previous;
    const sql = readFileSync(join(dir, file), "utf8");
    await execSql(sql);
  }, Promise.resolve());
}

async function createDb(): Promise<DbClient> {
  const connectionString = databaseUrl();

  if (connectionString) {
    const pool = wrapQuery(new Pool({ connectionString }));
    await applyMigrations((sql) => pool.query(sql));
    return pool;
  }

  if (process.env.VERCEL) {
    throw new Error(
      "DATABASE_URL is required on Vercel. Add it in Project Settings → Environment Variables.",
    );
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const pglite = new PGlite();
  await applyMigrations((sql) => pglite.exec(sql));
  return wrapQuery(pglite);
}

export function getDb(): Promise<DbClient> {
  const globalForDb = globalThis as GlobalDb;
  if (!globalForDb.__chaquinDb) {
    globalForDb.__chaquinDb = createDb().catch((error) => {
      globalForDb.__chaquinDb = undefined;
      throw error;
    });
  }
  return globalForDb.__chaquinDb;
}
