import "server-only";
import { query } from "./db";

// Chỉ đọc (SELECT). to_jsonb(...)->>'cột' cho phép cột tuỳ chọn không tồn tại mà không lỗi.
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

export const EXERCISES_SQL = `
  SELECT e.id::text AS id, e.name,
    to_jsonb(e)->>'description' AS description,
    to_jsonb(e)->>'instructions' AS instructions,
    to_jsonb(e)->>'parent_guidance' AS parent_guidance,
    coalesce((
      SELECT json_agg(to_jsonb(m) ORDER BY m.sort_order, m.id)
      FROM exercise_media m WHERE m.exercise_id = e.id
    ), '[]') AS media
  FROM exercises e
  WHERE e.is_published = TRUE
    AND EXISTS (SELECT 1 FROM exercise_skills es
                WHERE es.exercise_id = e.id AND es.skill_id::text = $1)
  ORDER BY e.sort_order, e.id`;

export async function getSkills(skillId = null) {
  return (await query(SKILLS_SQL, [FOOTBALL, skillId])).rows;
}

function toMedia(m) {
  let url = m.media_url ?? m.url ?? m.file_url ?? m.file_path ?? m.path;
  if (!url) return null;
  if (!/^(https?:|data:|\/)/.test(url)) url = "/" + url.replace(/^public\//, "");
  const video = /video/i.test(m.media_type ?? m.type ?? "") || /\.(mp4|webm|mov)(\?|$)/i.test(url);
  return { url, video };
}

export async function getExercises(skillId) {
  const { rows } = await query(EXERCISES_SQL, [skillId]);
  return rows.map((e) => ({ ...e, media: e.media.map(toMedia).filter(Boolean) }));
}
