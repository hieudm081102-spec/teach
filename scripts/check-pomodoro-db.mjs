// Chỉ đọc: node scripts/check-pomodoro-db.mjs
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: [".env.local", ".env"], quiet: true });
const client = new pg.Client({
  connectionString: process.env.MATH_DATABASE_URL,
  ssl: process.env.MATH_DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
});
await client.connect();
const tables = ["pomodoro_sessions", "pomodoro_settings"];
const columns = await client.query(
  `SELECT table_name, column_name, data_type, is_nullable, column_default
     FROM information_schema.columns WHERE table_name = ANY($1) ORDER BY table_name, ordinal_position`, [tables]);
console.table(columns.rows);
const constraints = await client.query(
  `SELECT conrelid::regclass::text AS "table", conname, pg_get_constraintdef(oid) AS definition
     FROM pg_constraint WHERE conrelid::regclass::text = ANY($1)`, [tables]);
console.table(constraints.rows);
await client.end();
