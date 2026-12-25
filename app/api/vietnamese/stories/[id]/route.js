import { NextResponse } from "next/server";
import { vietnameseQuery } from "@/lib/vietnamese-db";
import { getSessionUser } from "@/lib/math-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser(request);
    if (!user) return NextResponse.json({ error: "Vui lòng đăng nhập để xem truyện." }, { status: 401 });
    const { id } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      return NextResponse.json({ error: "Mã câu chuyện không hợp lệ." }, { status: 400 });
    }
    const storyResult = await vietnameseQuery(
      `SELECT s.id, s.title, s.summary, s.content, s.word_count, s.estimated_minutes, s.created_at,
              t.name AS topic, d.name AS duration, l.name AS level, g.name AS genre
       FROM reading_stories s
       JOIN reading_configs c ON c.id = s.config_id
       JOIN reading_topics t ON t.id = c.topic_id
       JOIN reading_durations d ON d.id = c.duration_id
       JOIN reading_levels l ON l.id = c.level_id
       JOIN reading_genres g ON g.id = c.genre_id
       WHERE s.id = $1 AND s.status = 'COMPLETED' LIMIT 1`, [id]
    );
    if (!storyResult.rowCount) return NextResponse.json({ error: "Không tìm thấy câu chuyện." }, { status: 404 });
    const questionsResult = await vietnameseQuery(
      `SELECT id, question, question_type, options, sort_order
       FROM reading_questions WHERE story_id = $1 ORDER BY sort_order, created_at`, [id]
    );
    return NextResponse.json({ success: true, story: storyResult.rows[0], questions: questionsResult.rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("VIETNAMESE STORY DETAIL ERROR:", error);
    return NextResponse.json({ error: "Không thể tải câu chuyện." }, { status: 500 });
  }
}
