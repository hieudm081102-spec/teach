import "server-only";
import { Pool } from "pg";

// Giữ một pool duy nhất khi Next.js tải lại module lúc dev
export function query(text, params) {
  if (!process.env.DATABASE_URL) throw new Error("Thiếu DATABASE_URL trong file .env");
  globalThis.pgPool ??= new Pool({ connectionString: process.env.DATABASE_URL });
  return globalThis.pgPool.query(text, params);
}
