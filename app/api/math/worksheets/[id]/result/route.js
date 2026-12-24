import { NextResponse } from "next/server";
import { getMathPool, getSessionUser } from "@/lib/math-db";

export const runtime = "nodejs";

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser(request);
    if (!user) return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
    const { id } = await params;
    const pool = getMathPool();
    const result = await pool.query(
      `SELECT a.id, a.total_questions, a.correct_count, a.wrong_count,
              a.score, a.duration_seconds, a.completed_at, a.answers
         FROM math_attempts a
         JOIN math_worksheets w ON w.id = a.worksheet_id
        WHERE a.worksheet_id = $1 AND a.user_id = $2 AND w.user_id = $2
        ORDER BY a.completed_at DESC LIMIT 1`,
      [id, String(user.id)]
    );
    if (!result.rowCount) return NextResponse.json({ error: "Chưa có kết quả bài làm." }, { status: 404 });
    return NextResponse.json({ attempt: result.rows[0] });
  } catch (error) {
    console.error("Get math result error:", error);
    return NextResponse.json({ error: "Không thể tải kết quả." }, { status: 500 });
  }
}
