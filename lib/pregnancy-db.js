
import { Pool } from "pg";
import "server-only";

const globalForPregnancyDB = globalThis;

const pregnancyPool =
  globalForPregnancyDB.pregnancyPool ||
  new Pool({
    connectionString: process.env.PREGNANCY_DATABASE_URL,
    ssl: {
      rejectUnauthorized: false,
    },
    max: 5,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPregnancyDB.pregnancyPool = pregnancyPool;
}

export async function pregnancyQuery(text, params = []) {
  const result = await pregnancyPool.query(text, params);
  return result;
}
