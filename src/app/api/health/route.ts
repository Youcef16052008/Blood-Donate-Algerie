import type { PoolClient } from "pg";
import { pool } from "@/db";
import { DATABASE_LOGIC } from "@/db/logic";
import { ensureReady } from "@/server/boot";

export const dynamic = "force-dynamic";

// TEMP-DIAG: stepwise database diagnostics for the production connection
// failure. Always returns 200 with per-step results so the failure point
// is readable from outside. REMOVE once diagnosed (restore the compact
// { ok, db } response from git history).
function redact(value: unknown): string {
  const message = value instanceof Error ? `${value.name}: ${value.message}` : String(value);
  return message
    .replace(/postgresql:\/\/[^\s"']+/gi, "[redacted-url]")
    .replace(/password=[^\s&"']+/gi, "password=[redacted]")
    .slice(0, 500);
}

function describeUrl(raw: string | undefined): Record<string, unknown> {
  if (!raw) return { present: false };
  try {
    const url = new URL(raw);
    return {
      present: true,
      host: url.hostname,
      port: url.port || "(default)",
      database: url.pathname.replace("/", ""),
      sslmode: url.searchParams.get("sslmode"),
      pgbouncer: url.searchParams.get("pgbouncer"),
      userKind: url.username.includes(".") ? "pooler-user" : "direct-user",
    };
  } catch {
    return { present: true, parseable: false };
  }
}

export async function GET() {
  const steps: Record<string, string> = {};
  let client: PoolClient | undefined;
  try {
    await pool.query("select 1 as one");
    steps.pool_query = "ok";
  } catch (error) {
    steps.pool_query = redact(error);
    console.error("[health-diag] pool_query", error);
  }
  try {
    client = await pool.connect();
    await client.query("select to_regclass('public.app_settings')::text as t");
    steps.client_query = "ok";
  } catch (error) {
    steps.client_query = redact(error);
    console.error("[health-diag] client_query", error);
  }
  if (client) {
    try {
      await client.query(DATABASE_LOGIC);
      steps.database_logic = "ok";
    } catch (error) {
      steps.database_logic = redact(error);
      console.error("[health-diag] database_logic", error);
    } finally {
      client.release();
    }
  } else {
    steps.database_logic = "skipped (no client)";
  }
  try {
    await ensureReady();
    steps.ensure_ready = "ok";
  } catch (error) {
    steps.ensure_ready = redact(error);
    console.error("[health-diag] ensure_ready", error);
  }
  const ok = Object.values(steps).every((value) => value === "ok");
  return Response.json({
    ok,
    db: Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL),
    diag: {
      env: {
        DATABASE_URL: Boolean(process.env.DATABASE_URL),
        POSTGRES_URL: Boolean(process.env.POSTGRES_URL),
        POSTGRES_URL_NON_POOLING: Boolean(process.env.POSTGRES_URL_NON_POOLING),
        SUPABASE_SERVICE_ROLE_KEY: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      },
      url: describeUrl(process.env.DATABASE_URL || process.env.POSTGRES_URL),
      steps,
    },
  });
}
