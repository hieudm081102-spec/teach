import { NextResponse } from "next/server";
import { getMathPool, getSessionUser } from "@/lib/math-db";

export const runtime = "nodejs";

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser(request);
    if (!user) return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
    const { id } = await params;
    const pool = getMathPool();
    const worksheet = await pool.query(
      `SELECT id, title, grade, question_count, created_at
         FROM math_worksheets WHERE id = $1 AND user_id = $2 LIMIT 1`,
      [id, String(user.id)]
    );
    if (!worksheet.rowCount) return NextResponse.json({ error: "Không tìm thấy bài tập." }, { status: 404 });
    const questions = await pool.query(
      `SELECT id, question_number, question_type, question_text
         FROM math_questions WHERE worksheet_id = $1 ORDER BY question_number`,
      [id]
    );
    return NextResponse.json({ worksheet: worksheet.rows[0], questions: questions.rows });
  } catch (error) {
    console.error("Get math worksheet error:", error);
    return NextResponse.json({ error: "Không thể tải bài tập." }, { status: 500 });
  }
}
