import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/math-db";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED_OPERATIONS = ["ADD", "SUBTRACT", "MULTIPLY", "DIVIDE"];
const COUNTS = [5, 10, 15, 20, 30];
const RANGES = [20, 100, 1000];
const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"];
const THEMES = ["RANDOM", "SCHOOL", "FAMILY", "SHOPPING", "ANIMALS", "FRUITS", "SPORTS", "DAILY_LIFE"];
const SYMBOLS = { ADD: "+", SUBTRACT: "-", MULTIPLY: "×", DIVIDE: "÷" };

function validateQuestion(q, index, config) {
  if (!q || typeof q.question !== "string" || !q.question.trim() || typeof q.answer !== "number" || !Number.isFinite(q.answer)) return false;
  if (!Array.isArray(q.numbers) || q.numbers.length < 2 || q.numbers.length > 4 || q.numbers.some(n => !Number.isInteger(n) || n < 0 || n > config.numberRange)) return false;
  if (!config.operations.includes(q.operator)) return false;
  const [a, b] = q.numbers;
  let expected;
  if (q.operator === "ADD") expected = a + b;
  if (q.operator === "SUBTRACT") expected = a - b;
  if (q.operator === "MULTIPLY") expected = a * b;
  if (q.operator === "DIVIDE") {
    if (!b || a % b !== 0) return false;
    expected = a / b;
  }
  if (!Number.isFinite(expected) || expected !== q.answer || expected < 0 || expected > config.numberRange) return false;
  if (config.exerciseType === "WORD_PROBLEM" && (!Array.isArray(q.solution) || !q.solution.length || typeof q.hint !== "string")) return false;
  if (q.unit != null && typeof q.unit !== "string") return false;
  return true;
}

export async function POST(request) {
  try {
    const user = await getSessionUser(request);
    if (!user) return NextResponse.json({ error: "Vui lòng đăng nhập để tạo bài tập." }, { status: 401 });
    const body = await request.json();
    const grade = Number(body?.grade);
    const numberRange = Number(body?.numberRange);
    const questionCount = Number(body?.questionCount);
    const exerciseType = body?.exerciseType;
    const difficulty = body?.difficulty;
    const operations = [...new Set(Array.isArray(body?.operations) ? body.operations : [])];
    const theme = body?.theme || "RANDOM";

    if (![1,2,3,4,5].includes(grade) || !["ARITHMETIC","WORD_PROBLEM"].includes(exerciseType) ||
      !operations.length || operations.some(op => !ALLOWED_OPERATIONS.includes(op)) ||
      !RANGES.includes(numberRange) || !COUNTS.includes(questionCount) ||
      !DIFFICULTIES.includes(difficulty) || !THEMES.includes(theme)) {
      return NextResponse.json({ error: "Cấu hình bài tập không hợp lệ." }, { status: 400 });
    }
    if (grade === 1 && operations.some(op => !["ADD","SUBTRACT"].includes(op))) {
      return NextResponse.json({ error: "Lớp 1 chỉ hỗ trợ phép cộng và phép trừ." }, { status: 400 });
    }
    if (grade <= 2 && numberRange === 1000) {
      return NextResponse.json({ error: "Phạm vi 1.000 chưa được bật cho lớp này." }, { status: 400 });
    }
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Chưa cấu hình GEMINI_API_KEY trong file .env." }, { status: 503 });

    const config = { grade, numberRange, questionCount, exerciseType, difficulty, operations };
    const themeNames = { RANDOM:"ngẫu nhiên", SCHOOL:"trường học", FAMILY:"gia đình", SHOPPING:"mua sắm", ANIMALS:"động vật", FRUITS:"hoa quả", SPORTS:"thể thao", DAILY_LIFE:"đời sống hằng ngày" };
    const difficultyNames = { EASY:"Dễ", MEDIUM:"Trung bình", HARD:"Khó" };
    const systemPrompt = `Bạn là giáo viên tiểu học Việt Nam, chuyên tạo bài tập Toán chính xác. Hãy tạo đúng ${questionCount} câu cho học sinh lớp ${grade}. Dạng: ${exerciseType === "ARITHMETIC" ? "PHÉP TÍNH" : "TOÁN CÓ LỜI VĂN"}. Chỉ được dùng các phép tính: ${operations.join(", ")}. Phạm vi MỌI số trong đề và đáp án: từ 0 đến ${numberRange}. Độ khó: ${difficultyNames[difficulty]}. ${exerciseType === "WORD_PROBLEM" ? `Bối cảnh: ${themeNames[theme]}. Viết tiếng Việt tự nhiên, gần gũi, đủ dữ kiện, không mơ hồ; có gợi ý và lời giải từng bước.` : "Câu hỏi chỉ là phép tính ngắn, không phải bài toán lời văn."}
Tuân thủ kiến thức phổ thông Việt Nam lớp ${grade}, không đưa kiến thức vượt lớp. Với phép chia chỉ dùng phép chia hết, không có số thập phân. Phép trừ không âm. Không lặp câu hỏi. numbers là hai toán hạng đúng theo thứ tự thực hiện; operator là một trong ${ALLOWED_OPERATIONS.join(", ")}; answer phải đúng tuyệt đối. Mỗi câu có question, operator, numbers, answer, unit (chuỗi hoặc null), hint (chuỗi), solution (mảng chuỗi). Với phép tính, hint và solution vẫn phải có. Chỉ trả JSON đúng schema, không markdown.`;

    const schema = {
      type: "OBJECT", properties: {
        questions: { type: "ARRAY", items: { type: "OBJECT", properties: {
          question: { type: "STRING" },
          operator: { type: "STRING", enum: ALLOWED_OPERATIONS },
          numbers: { type: "ARRAY", items: { type: "INTEGER" } },
          answer: { type: "NUMBER" },
          unit: { type: "STRING", nullable: true },
          hint: { type: "STRING" },
          solution: { type: "ARRAY", items: { type: "STRING" } }
        }, required: ["question","operator","numbers","answer","unit","hint","solution"] } }
      }, required: ["questions"]
    };

    let questions = null;
let lastError = "";

const GEMINI_MODEL = "gemini-3.5-flash-lite";

for (let attempt = 0; attempt < 2; attempt++) {

  // Khai báo prompt trước khi gọi API
  const prompt = attempt === 0
    ? systemPrompt
    : `${systemPrompt}
       Lần trước có câu không hợp lệ.
       Hãy tự kiểm tra lại toàn bộ phép tính,
       đáp án và trả đủ đúng số câu.`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      signal: AbortSignal.timeout(50000),
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: "application/json",
          responseSchema: schema
        }
      })
    }
  );

  const result = await response.json();

  if (!response.ok) {
    const message = result?.error?.message || "Gemini API gặp lỗi.";

    if (response.status === 429) {
      throw new Error("Gemini đã hết lượt sử dụng. Vui lòng thử lại sau.");
    }

    throw new Error(message);
  }

  const raw = result?.candidates?.[0]?.content?.parts
    ?.map(p => p.text || "")
    .join("");

  try {
    const parsed = JSON.parse(raw);
    const list = parsed.questions;

    if (
      Array.isArray(list) &&
      list.length === questionCount &&
      list.every((q, i) => validateQuestion(q, i, config))
    ) {
      const unique = new Set(
        list.map(q => q.question.trim().toLocaleLowerCase("vi"))
      );

      if (unique.size === list.length) {
        questions = list;
        break;
      }
    }

    lastError = "Câu hỏi bị trùng hoặc đáp án chưa chính xác.";

  } catch {
    lastError = "Gemini trả về JSON không hợp lệ.";
  }
}

if (!questions) {
  throw new Error(`${lastError} Vui lòng nhấn tạo lại.`);
}
    
    return NextResponse.json({
  success: true,
  grade,
  exercise_type: exerciseType,
  difficulty,
  difficulty_label: difficultyNames[difficulty],
  questions: questions.map((q, i) => ({
    ...q,
    question_number: i + 1,
    display_operator: SYMBOLS[q.operator]
  }))
});
  } catch (error) {
    console.error("MATH AI GENERATE ERROR:", error);
    const message = error.name === "TimeoutError" ? "Gemini phản hồi quá lâu. Vui lòng thử lại." : error.message || "Không thể tạo bài tập lúc này.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
