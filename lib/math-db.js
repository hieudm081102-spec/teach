import "server-only";
import pg from "pg";

const { Pool } = pg;
const globalForMath = globalThis;

export function getMathPool() {
  if (!process.env.MATH_DATABASE_URL) {
    throw new Error("Thiếu MATH_DATABASE_URL trong file .env");
  }
  if (!globalForMath.mathPool) {
    globalForMath.mathPool = new Pool({
      connectionString: process.env.MATH_DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: process.env.MATH_DATABASE_SSL === "false"
        ? false
        : { rejectUnauthorized: false },
    });
  }
  return globalForMath.mathPool;
}

export async function getSessionUser(request) {
  const token = request.cookies.get("daycon_session")?.value;
  if (!token) return null;
  const { createHash } = await import("crypto");
  const tokenHash = createHash("sha256").update(token).digest("hex");

  // Xác thực bằng chính hệ thống session hiện tại của Daycon.
  const authPool = globalForMath.authPool ??
    new Pool({
      connectionString: process.env.AUTH_DATABASE_URL,
      max: 3,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: { rejectUnauthorized: false },
    });
  globalForMath.authPool = authPool;

  const result = await authPool.query(
    `SELECT u.id, u.username
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > NOW()
      LIMIT 1`,
    [tokenHash]
  );
  return result.rows[0] || null;
}
