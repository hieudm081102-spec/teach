// Chạy: node scripts/check-pregnancy-db.mjs
// Chỉ ĐỌC (không sửa dữ liệu). In ra cột của các bảng Mẹ Bầu và cho biết
// 2 bảng mới (nhật ký, thực phẩm) đã được tạo chưa.
import "dotenv/config";
import pg from "pg";

const client = new pg.Client({
  connectionString: process.env.PREGNANCY_DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

const tables = [
  "pregnancy_profiles",
  "maternal_weights",
  "pregnancy_events",
  "pregnancy_milestones",
  "fetal_weekly_developments",
  "pregnancy_diary_entries",
  "pregnancy_weekly_foods",
];

const { rows } = await client.query(
  `SELECT table_name,
          string_agg(column_name || ' ' || data_type, ', ' ORDER BY ordinal_position) AS columns
   FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = ANY($1)
   GROUP BY table_name`,
  [tables]
);

for (const name of tables) {
  const found = rows.find((r) => r.table_name === name);
  console.log(`\n== ${name}: ${found ? "ĐÃ CÓ" : "CHƯA CÓ"}`);
  if (found) console.log(found.columns);
}

const counts = await client.query(
  `SELECT (SELECT count(*) FROM fetal_weekly_developments) AS fetal_weeks,
          (SELECT count(*) FROM pregnancy_milestones) AS milestones`
).catch(() => null);
if (counts) console.table(counts.rows);

await client.end();
