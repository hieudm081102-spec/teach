// Chạy: node scripts/check-db.mjs  (chỉ đọc, không sửa dữ liệu)
import "dotenv/config";
import pg from "pg";

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const { rows } = await client.query(`
  SELECT table_name, string_agg(column_name, ', ' ORDER BY ordinal_position) AS columns
  FROM information_schema.columns
  WHERE table_name IN ('sports','sport_categories','skills','exercises','exercise_skills','exercise_media','skill_levels')
  GROUP BY table_name`);
console.table(rows);

const levelRows = await client.query(`
  SELECT table_name, column_name, data_type
  FROM information_schema.columns
  WHERE (table_name = 'exercises' AND column_name = 'level_id')
     OR table_name = 'skill_levels'
  ORDER BY table_name, ordinal_position`);
console.table(levelRows.rows);
const counts = await client.query(`
  SELECT s.name AS skill, count(e.id) FILTER (WHERE e.is_published) AS published
  FROM skills s
  LEFT JOIN exercise_skills es ON es.skill_id = s.id
  LEFT JOIN exercises e ON e.id = es.exercise_id
  GROUP BY s.id, s.name`);
console.table(counts.rows);
await client.end();
