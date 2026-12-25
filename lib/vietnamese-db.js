import "server-only";
import pg from "pg";

const { Pool } = pg;
const globalForVietnamese = globalThis;

export function getVietnamesePool() {
  const connectionString = process.env.VIETNAMESE_DATABASE_URL;
  if (!connectionString) {
    throw new Error("Thiếu VIETNAMESE_DATABASE_URL trong file .env.");
  }
  if (!globalForVietnamese.vietnamesePool) {
    globalForVietnamese.vietnamesePool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: process.env.VIETNAMESE_DATABASE_SSL === "false"
        ? false
        : { rejectUnauthorized: false },
    });
  }
  return globalForVietnamese.vietnamesePool;
}

export async function vietnameseQuery(text, params = []) {
  return getVietnamesePool().query(text, params);
}
