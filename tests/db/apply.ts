// Applies the Supabase shim and every migration to a fresh test database.
// Used as vitest globalSetup for the db project and by `npm run db:test:reset`.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";

const ROOT = join(__dirname, "..", "..");

export function testDatabaseUrl(): string {
  return process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:54329/postgres";
}

export async function resetDatabase(): Promise<void> {
  const url = new URL(testDatabaseUrl());
  const dbName = "offcampus_test";
  const admin = new Client({ connectionString: url.toString() });
  await admin.connect();
  await admin.query(`drop database if exists ${dbName} with (force)`);
  await admin.query(`create database ${dbName}`);
  await admin.end();

  url.pathname = `/${dbName}`;
  process.env.OFFCAMPUS_TEST_DB = url.toString();
  const db = new Client({ connectionString: url.toString() });
  await db.connect();
  try {
    await db.query(readFileSync(join(ROOT, "tests/db/supabase-shim.sql"), "utf8"));
    const dir = join(ROOT, "supabase/migrations");
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
      try {
        await db.query(readFileSync(join(dir, file), "utf8"));
      } catch (err) {
        throw new Error(`Migration ${file} failed: ${(err as Error).message}`);
      }
    }
  } finally {
    await db.end();
  }
}

export default async function setup() {
  await resetDatabase();
}
