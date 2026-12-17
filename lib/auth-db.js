
import "server-only";
import pg from "pg";

const { Pool } = pg;

const globalForAuthDb = globalThis;

const authPool =
  globalForAuthDb.authPool ??
  new Pool({
    connectionString: process.env.AUTH_DATABASE_URL,
    ssl: {
      rejectUnauthorized: false,
    },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForAuthDb.authPool = authPool;
}

export async function authQuery(text, params = []) {
  return authPool.query(text, params);
}
