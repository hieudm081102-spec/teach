
import { NextResponse } from "next/server";
import { vietnameseQuery } from "@/lib/vietnamese-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [
      topics,
      durations,
      levels,
      genres,
      skills,
    ] = await Promise.all([
      vietnameseQuery(`
        SELECT id, name, description
        FROM reading_topics
        WHERE is_active = TRUE
        ORDER BY sort_order, name
      `),

      vietnameseQuery(`
        SELECT id, name, minutes
        FROM reading_durations
        WHERE is_active = TRUE
        ORDER BY sort_order, minutes
      `),

      vietnameseQuery(`
        SELECT id, name, grade_min, grade_max, description
        FROM reading_levels
        WHERE is_active = TRUE
        ORDER BY sort_order, grade_min
      `),

      vietnameseQuery(`
        SELECT id, name, description
        FROM reading_genres
        WHERE is_active = TRUE
        ORDER BY sort_order, name
      `),

      vietnameseQuery(`
        SELECT id, name, description
        FROM reading_skills
        WHERE is_active = TRUE
        ORDER BY sort_order, name
      `),
    ]);

    return NextResponse.json({
      success: true,
      topics: topics.rows,
      durations: durations.rows,
      levels: levels.rows,
      genres: genres.rows,
      skills: skills.rows,

      // Cấu hình số câu hỏi là tùy chọn,
      // không bắt buộc phải có dữ liệu trong database.
      questionCounts: [],
    }, {
      headers: {
        "Cache-Control": "no-store",
      },
    });

  } catch (error) {
    console.error("VIETNAMESE CONFIG ERROR:", error);

    return NextResponse.json({
      success: false,
      error: "Không thể tải cấu hình Tiếng Việt. Hãy kiểm tra kết nối database và các bảng reading_*.",
    }, {
      status: 500,
    });
  }
}
