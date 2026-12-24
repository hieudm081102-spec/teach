
import { NextResponse } from "next/server";
import { getMathPool, getSessionUser } from "@/lib/math-db";
import { generateQuestions } from "@/lib/math-generator";

export const runtime = "nodejs";

const ALLOWED_OPS = ["ADD", "SUBTRACT", "MULTIPLY", "DIVIDE"];
const ALLOWED_RANGES = [20, 100, 1000];
const ALLOWED_COUNTS = [10, 20, 30, 40, 50];

export async function POST(request) {
  let client = null;
  let transactionStarted = false;

  try {
    // 1. Kiểm tra đăng nhập
    const user = await getSessionUser(request);

    if (!user) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để tạo bài tập." },
        { status: 401 }
      );
    }

    // 2. Đọc và kiểm tra dữ liệu đầu vào
    const body = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Dữ liệu gửi lên không hợp lệ." },
        { status: 400 }
      );
    }

    const operations = [
      ...new Set(
        Array.isArray(body.operations)
          ? body.operations
          : []
      ),
    ];

    const max = Number(body.numberRange);
    const count = Number(body.questionCount);

    if (
      !operations.length ||
      operations.some(
        (op) =>
          typeof op !== "string" ||
          !ALLOWED_OPS.includes(op)
      )
    ) {
      return NextResponse.json(
        { error: "Hãy chọn ít nhất một phép tính hợp lệ." },
        { status: 400 }
      );
    }

    if (
      !ALLOWED_RANGES.includes(max) ||
      !ALLOWED_COUNTS.includes(count)
    ) {
      return NextResponse.json(
        { error: "Phạm vi số hoặc số lượng câu không hợp lệ." },
        { status: 400 }
      );
    }

    // 3. Sinh câu hỏi
    const questions = generateQuestions(operations, max, count);

    if (!Array.isArray(questions) || questions.length !== count) {
      throw new Error(
        `Bộ tạo câu hỏi trả về ${questions?.length ?? 0} câu, yêu cầu ${count} câu.`
      );
    }

    const operationNames = {
      ADD: "Cộng",
      SUBTRACT: "Trừ",
      MULTIPLY: "Nhân",
      DIVIDE: "Chia",
    };

    const operationLabel = operations
      .map((op) => operationNames[op])
      .join(" + ");

    const title = `Toán lớp 2 – ${operationLabel}`;

    // 4. Kết nối database
    const pool = getMathPool();

    if (!pool) {
      throw new Error("Không khởi tạo được kết nối Math Database.");
    }

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    // 5. Tạo phiếu bài tập
    const worksheetResult = await client.query(
      `INSERT INTO math_worksheets
        (
          user_id,
          grade,
          title,
          worksheet_type,
          operation,
          number_range_min,
          number_range_max,
          difficulty,
          question_count,
          answer_display
        )
       VALUES ($1, 2, $2, 'ARITHMETIC', $3, 0, $4, 'BASIC', $5, 'AT_END')
       RETURNING id, title, grade, question_count, created_at`,
      [
        String(user.id),
        title,
        operations.join(","),
        max,
        count,
      ]
    );

    const worksheet = worksheetResult.rows[0];

    if (!worksheet) {
      throw new Error("Không tạo được phiếu bài tập trong database.");
    }

    // 6. Lưu từng câu hỏi
    const savedQuestions = [];

    for (const q of questions) {
      const inserted = await client.query(
        `INSERT INTO math_questions
          (
            worksheet_id,
            question_number,
            question_type,
            question_text,
            operand_a,
            operand_b,
            operator,
            correct_answer,
            solution,
            solution_steps
          )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
         RETURNING id`,
        [
  worksheet.id,
  q.question_number,
  q.question_type,
  q.question_text,
  q.operand_a,
  q.operand_b,
  {
    "+": "ADD",
    "-": "SUBTRACT",
    "×": "MULTIPLY",
    "*": "MULTIPLY",
    "÷": "DIVIDE",
    "/": "DIVIDE",
    ADD: "ADD",
    SUBTRACT: "SUBTRACT",
    MULTIPLY: "MULTIPLY",
    DIVIDE: "DIVIDE",
  }[q.operator] ?? q.operator,
  String(q.correct_answer),
  q.solution ?? null,
  JSON.stringify(q.solution_steps ?? []),
]
      );

      if (!inserted.rows[0]) {
        throw new Error(
          `Không lưu được câu hỏi số ${q.question_number}.`
        );
      }

      savedQuestions.push({
        ...q,
        id: inserted.rows[0].id,
      });
    }

    // 7. Hoàn tất transaction
    await client.query("COMMIT");
    transactionStarted = false;

    // 8. Trả kết quả cho giao diện
    return NextResponse.json(
      {
        worksheet,
        questions: savedQuestions.map(
          ({ correct_answer, solution, solution_steps, ...q }) => q
        ),
      },
      { status: 201 }
    );

  } catch (error) {
    // Rollback nếu transaction đã bắt đầu
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("MATH ROLLBACK ERROR:", rollbackError);
      }
    }

    // In lỗi chi tiết trong terminal
    console.error("CREATE MATH WORKSHEET ERROR:", error);

    console.error("POSTGRES ERROR DETAIL:", {
      message: error.message,
      code: error.code,
      detail: error.detail,
      constraint: error.constraint,
      table: error.table,
      column: error.column,
      routine: error.routine,
    });

    return NextResponse.json(
      {
        error: "Không thể tạo bài tập lúc này.",
        ...(process.env.NODE_ENV === "development"
          ? {
              detail: error.message,
              code: error.code ?? null,
            }
          : {}),
      },
      { status: 500 }
    );

  } finally {
    if (client) {
      client.release();
    }
  }
}
