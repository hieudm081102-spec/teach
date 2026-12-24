import { NextResponse } from "next/server";
import { getMathPool, getSessionUser } from "@/lib/math-db";

export const runtime = "nodejs";

export async function POST(request, { params }) {
  let client;
  try {
    const user = await getSessionUser(request);
    if (!user) return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
    const { id } = await params;
    const body = await request.json();
    const answers = body.answers;
    const duration = Math.max(0, Math.min(86400, Math.floor(Number(body.durationSeconds) || 0)));
    if (!Array.isArray(answers)) return NextResponse.json({ error: "Dữ liệu câu trả lời không hợp lệ." }, { status: 400 });

    const pool = getMathPool();
    client = await pool.connect();
    await client.query("BEGIN");
    const owner = await client.query(
      `SELECT id, title, question_count FROM math_worksheets
        WHERE id = $1 AND user_id = $2 FOR UPDATE`,
      [id, String(user.id)]
    );
    if (!owner.rowCount) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Không tìm thấy bài tập." }, { status: 404 });
    }
    const dbQuestions = await client.query(
      `SELECT id, question_number, question_text, correct_answer, solution, solution_steps
         FROM math_questions WHERE worksheet_id = $1 ORDER BY question_number`,
      [id]
    );
    const submitted = new Map(answers.map((a) => [String(a.questionId), String(a.answer ?? "").trim()]));
    let correct = 0;
    const review = dbQuestions.rows.map((q) => {
      const answer = submitted.get(q.id) ?? "";
      const isCorrect = answer !== "" && answer === String(q.correct_answer).trim();
      if (isCorrect) correct += 1;
      return {
        questionId: q.id,
        questionNumber: q.question_number,
        questionText: q.question_text,
        userAnswer: answer,
        correctAnswer: q.correct_answer,
        isCorrect,
        solution: q.solution,
        solutionSteps: q.solution_steps,
      };
    });
    const total = dbQuestions.rowCount;
    const unanswered = review.filter((q) => !q.userAnswer).length;
    const wrong = total - correct - unanswered;
    const score = total ? Number(((correct / total) * 10).toFixed(1)) : 0;

    const attempt = await client.query(
      `INSERT INTO math_attempts
        (worksheet_id, user_id, answers, total_questions, correct_count,
         wrong_count, score, duration_seconds)
       VALUES ($1, $2, $3::jsonb, $4, $5, $6, $7, $8)
       RETURNING id, total_questions, correct_count, wrong_count, score,
                 duration_seconds, completed_at`,
      [id, String(user.id), JSON.stringify(review.map(({ questionId, userAnswer, isCorrect }) => ({ questionId, answer: userAnswer, isCorrect }))),
       total, correct, wrong, score, duration]
    );
    await client.query("COMMIT");
    return NextResponse.json({
      attempt: attempt.rows[0],
      summary: { total, correct, wrong, unanswered, score, completionRate: total ? Math.round((total - unanswered) / total * 100) : 0 },
      review,
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK").catch(() => {});
    console.error("Submit math worksheet error:", error);
    return NextResponse.json({ error: "Không thể chấm bài lúc này." }, { status: 500 });
  } finally {
    client?.release();
  }
}
