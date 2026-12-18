import "server-only";
import pg from "pg";

const { Pool } = pg;
const globalForPregnancyDB = globalThis;

function getPregnancyPool() {
  if (!process.env.PREGNANCY_DATABASE_URL) {
    throw new Error("Thiếu biến môi trường PREGNANCY_DATABASE_URL.");
  }

  globalForPregnancyDB.pregnancyPool ??= new Pool({
    connectionString: process.env.PREGNANCY_DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  return globalForPregnancyDB.pregnancyPool;
}

export async function pregnancyQuery(text, params = []) {
  return getPregnancyPool().query(text, params);
}
