import "server-only";
import { query } from "./db";

// Danh sách kỹ năng bóng đá được lấy từ PostgreSQL, không khai báo cứng trong giao diện.
export const FOOTBALL = ["bóng đá", "đá bóng", "football", "soccer", "bong-da", "da-bong"];

export const SKILLS_SQL = `
  SELECT s.id::text AS id, s.name, c.name AS category
  FROM skills s
  JOIN sport_categories c ON c.id::text =
    coalesce(to_jsonb(s)->>'sport_category_id', to_jsonb(s)->>'category_id')
  JOIN sports sp ON sp.id = c.sport_id
  WHERE (lower(sp.name) = ANY($1) OR lower(to_jsonb(sp)->>'slug') = ANY($1))
    AND ($2::text IS NULL OR s.id::text = $2)
  ORDER BY (to_jsonb(c)->>'sort_order')::int NULLS LAST, c.id,
           (to_jsonb(s)->>'sort_order')::int NULLS LAST, s.id`;

export async function getSkills(skillId = null) {
  return (await query(SKILLS_SQL, [FOOTBALL, skillId])).rows;
}

// Mỗi kỹ năng có các level riêng trong skill_levels.
export const LEVELS_SQL = `
  SELECT sl.id::text AS id, sl.name,
         COALESCE(sl.sort_order, 0) AS sort_order,
         sl.skill_id::text AS skill_id
  FROM skill_levels sl
  WHERE sl.skill_id::text = $1
    AND sl.is_active = TRUE
  ORDER BY sl.sort_order ASC, sl.id ASC`;

export async function getLevels(skillId) {
  return (await query(LEVELS_SQL, [skillId])).rows;
}

export const EXERCISES_SQL = `
  SELECT e.id::text AS id, e.name,
    to_jsonb(e)->>'description' AS description,
    to_jsonb(e)->>'instructions' AS instructions,
    to_jsonb(e)->>'parent_guidance' AS parent_guidance,
    COALESCE((
      SELECT json_agg(to_jsonb(m) ORDER BY m.sort_order NULLS LAST, m.id)
      FROM exercise_media m WHERE m.exercise_id = e.id
    ), '[]'::json) AS media
  FROM exercises e
  WHERE e.is_published = TRUE
    AND e.level_id::text = $1
  ORDER BY e.sort_order ASC NULLS LAST, e.id ASC`;

function toMedia(m) {
  let url = m.media_url ?? m.url ?? m.file_url ?? m.file_path ?? m.path;
  if (!url) return null;
  if (!/^(https?:|data:|\/)/.test(url)) url = "/" + url.replace(/^public\//, "");
  const video = /video/i.test(m.media_type ?? m.type ?? "") || /\.(mp4|webm|mov)(\?|$)/i.test(url);
  return { url, video };
}

export async function getExercises(levelId) {
  const { rows } = await query(EXERCISES_SQL, [levelId]);
  return rows.map((exercise) => ({
    ...exercise,
    media: (Array.isArray(exercise.media) ? exercise.media : []).map(toMedia).filter(Boolean),
  }));
}

// Kỹ năng và level đang chọn, ghép từ hai truy vấn sẵn có
export async function getSkillAndLevels(skillId, levelId) {
  const [skill] = await getSkills(skillId);
  const levels = skill ? await getLevels(skillId) : [];
  const i = levels.findIndex((l) => l.id === levelId);
  return { skill, levels, level: i < 0 ? undefined : { ...levels[i], number: i + 1 } };
}
