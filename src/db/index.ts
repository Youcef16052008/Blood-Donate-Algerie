import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

const isSupabase = /supabase\.com|supabase\.co|:6543\b/i.test(databaseUrl ?? "");

function withoutSslMode(raw: string): string {
  try {
    const url = new URL(raw);
    url.searchParams.delete("sslmode");
    return url.toString();
  } catch {
    return raw;
  }
}

// The Supabase-Vercel integration sets ?sslmode=require, which makes pg
// verify the pooler certificate against public CAs — but Supabase's chain
// is self-signed, so every connection dies with "self-signed certificate
// in certificate chain". Strip sslmode and skip CA verification for
// Supabase hosts (TLS stays on; only chain verification is skipped).
// Verified live via /api/health diagnostics (2026-12-26).
const effectiveUrl = databaseUrl && isSupabase ? withoutSslMode(databaseUrl) : databaseUrl;

/**
 * Deferred failure: Next.js collects route config at build time without env
 * variables, so the pool is only created (and DATABASE_URL enforced) at runtime.
 */
const unavailablePool = {
  connect: async () => {
    throw new Error("DATABASE_URL (or POSTGRES_URL) is required");
  },
  query: async () => {
    throw new Error("DATABASE_URL (or POSTGRES_URL) is required");
  },
  end: async () => {},
} as unknown as Pool;

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  (databaseUrl
    ? new Pool({
        connectionString: effectiveUrl,
        // Supavisor transaction pooler (port 6543) on Vercel Serverless: small, short-lived pool.
        // Safe with node-postgres/drizzle: pg uses unnamed prepared statements (no named PREPARE),
        // so there is no `prepare: false` postgres-js toggle to set here.
        max: Number(process.env.DB_POOL_MAX ?? (isSupabase ? 10 : 5)),
        idleTimeoutMillis: 20_000,
        connectionTimeoutMillis: 10_000,
        maxUses: 7_500,
        allowExitOnIdle: true,
        application_name: "hayatdz",
        // Supabase pooler uses TLS; don't enforce CA-chain validation here because
        // the pooler chain is self-signed (see withoutSslMode above).
        ...(isSupabase ? { ssl: { rejectUnauthorized: false } } : {}),
      })
    : unavailablePool);

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
