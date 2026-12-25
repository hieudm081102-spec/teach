
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/math-db";
import { getVietnamesePool } from "@/lib/vietnamese-db";

export const runtime = "nodejs";
export const maxDuration = 60;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const AI_PROVIDERS = [
  {
    name: "Groq",
    url: "https://api.groq.com/openai/v1/chat/completions",
    key: process.env.GROQ_API_KEY,
    model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
  },
  {
    name: "OpenRouter",
    url: "https://openrouter.ai/api/v1/chat/completions",
    key: process.env.OPENROUTER_API_KEY,
    model: process.env.OPENROUTER_MODEL || "openrouter/free",
  },
].filter((provider) => provider.key);

function validQuestion(question) {
  if (!question || typeof question.question !== "string" || !question.question.trim()) return false;
  if (question.question_type !== "MULTIPLE_CHOICE") return false;
  if (!Array.isArray(question.options) || question.options.length !== 4) return false;
  if (question.options.some((option) => typeof option !== "string" || !option.trim())) return false;
  if (new Set(question.options.map((option) => option.trim())).size !== 4) return false;
  if (typeof question.correct_answer !== "string" || !question.options.includes(question.correct_answer)) return false;
  return question.explanation == null || typeof question.explanation === "string";
}

function parseAIJson(raw) {
  if (Array.isArray(raw)) {
    raw = raw.map((item) => item.text || "").join("");
  }

  if (typeof raw !== "string" || !raw.trim()) {
    throw new Error("AI không trả về nội dung truyện.");
  }

  let cleaned = raw.trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start < 0 || end <= start) throw new Error("AI trả về JSON không hợp lệ.");

    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

async function generateWithAI(prompt) {
  if (!AI_PROVIDERS.length) {
    throw new Error("Chưa cấu hình GROQ_API_KEY hoặc OPENROUTER_API_KEY trong .env.local.");
  }

  const errors = [];

  for (const provider of AI_PROVIDERS) {
    try {
      console.log(`VIETNAMESE AI: Trying ${provider.name} (${provider.model})`);

      const response = await fetch(provider.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${provider.key}`,
          ...(provider.name === "OpenRouter"
            ? { "HTTP-Referer": "https://daycon.vercel.app", "X-Title": "Daycon" }
            : {}),
        },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          model: provider.model,
          messages: [
            {
              role: "system",
              content: "Bạn là tác giả truyện thiếu nhi Việt Nam. Luôn trả về JSON hợp lệ theo yêu cầu. Không sử dụng markdown.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.75,
          max_tokens: 8192,
          response_format: { type: "json_object" },
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        const message =
          result?.error?.message ||
          result?.message ||
          `HTTP ${response.status}`;

        throw new Error(`${provider.name}: ${message}`);
      }

      const raw = result?.choices?.[0]?.message?.content;
      const story = parseAIJson(raw);

      console.log(`VIETNAMESE AI SUCCESS: ${provider.name}`);

      return {
        story,
        model: `${provider.name}/${provider.model}`,
      };
    } catch (error) {
      console.error(`VIETNAMESE ${provider.name} ERROR:`, error.message);
      errors.push(`${provider.name}: ${error.message}`);
    }
  }

  throw new Error(
    "Các nhà cung cấp AI hiện không khả dụng. " +
    errors.join(" | ")
  );
}

export async function POST(request) {
  let client;

  try {
    const user = await getSessionUser(request);

    if (!user) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập Daycon trước khi tạo truyện." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const { topicId, durationId, levelId, genreId } = body || {};
    const skillIds = [...new Set(Array.isArray(body?.skillIds) ? body.skillIds : [])];
    const questionCount = Number(body?.questionCount);
    const storyIdea = typeof body?.storyIdea === "string" ? body.storyIdea.trim() : "";

    if (![topicId, durationId, levelId, genreId].every(
      (id) => typeof id === "string" && UUID_RE.test(id)
    )) {
      return NextResponse.json(
        { error: "Vui lòng chọn đầy đủ chủ đề, thời lượng, trình độ và thể loại." },
        { status: 400 }
      );
    }

    if (!skillIds.length || skillIds.length > 8 || skillIds.some((id) => !UUID_RE.test(id))) {
      return NextResponse.json(
        { error: "Hãy chọn ít nhất một kỹ năng muốn rèn luyện." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 20) {
      return NextResponse.json(
        { error: "Số lượng câu hỏi không hợp lệ." },
        { status: 400 }
      );
    }

    if (storyIdea.length > 300) {
      return NextResponse.json(
        { error: "Gợi ý câu chuyện tối đa 300 ký tự." },
        { status: 400 }
      );
    }

    const pool = getVietnamesePool();

    const [
      topicResult,
      durationResult,
      levelResult,
      genreResult,
      skillResult,
    ] = await Promise.all([
      pool.query(
        "SELECT id, name FROM reading_topics WHERE id = $1 AND is_active = TRUE",
        [topicId]
      ),
      pool.query(
        "SELECT id, name, minutes FROM reading_durations WHERE id = $1 AND is_active = TRUE",
        [durationId]
      ),
      pool.query(
        "SELECT id, name, grade_min, grade_max, description FROM reading_levels WHERE id = $1 AND is_active = TRUE",
        [levelId]
      ),
      pool.query(
        "SELECT id, name, description FROM reading_genres WHERE id = $1 AND is_active = TRUE",
        [genreId]
      ),
      pool.query(
        "SELECT id, name, description FROM reading_skills WHERE id = ANY($1::uuid[]) AND is_active = TRUE ORDER BY sort_order, name",
        [skillIds]
      ),
    ]);

    if (
      !topicResult.rowCount ||
      !durationResult.rowCount ||
      !levelResult.rowCount ||
      !genreResult.rowCount ||
      skillResult.rowCount !== skillIds.length
    ) {
      return NextResponse.json(
        { error: "Một hoặc nhiều lựa chọn không còn hợp lệ. Vui lòng tải lại trang và chọn lại." },
        { status: 400 }
      );
    }

    const topic = topicResult.rows[0];
    const duration = durationResult.rows[0];
    const level = levelResult.rows[0];
    const genre = genreResult.rows[0];
    const skills = skillResult.rows;

    const minWords = Math.max(100, Math.round(duration.minutes * 75));
    const maxWords = Math.round(duration.minutes * 105);

    const prompt = `
Bạn là tác giả truyện thiếu nhi Việt Nam và giáo viên tiểu học.
Hãy sáng tác một truyện mới, tự nhiên, hấp dẫn, an toàn, không bạo lực đáng sợ.

THÔNG TIN BẮT BUỘC:

- Chủ đề chính: ${topic.name}.
- Thời lượng đọc: khoảng ${duration.minutes} phút.
- Độ dài mục tiêu: ${minWords}-${maxWords} từ tiếng Việt.
- Trình độ: ${level.name} (phạm vi lớp ${level.grade_min}-${level.grade_max}).
${level.description || ""}
- Thể loại: ${genre.name}.
${genre.description || ""}
- Kỹ năng cần lồng ghép tự nhiên: ${skills.map((s) => s.name).join(", ")}.
- Gợi ý bổ sung: ${storyIdea || "Không có"}.

YÊU CẦU:

1. Viết tiếng Việt có dấu, tự nhiên, đúng lứa tuổi.
2. Có mở đầu, diễn biến và kết thúc rõ ràng.
3. Chia đoạn dễ đọc.
4. Không đưa thông tin sai lệch hoặc bài học áp đặt.
5. Tạo chính xác ${questionCount} câu hỏi trắc nghiệm đọc hiểu.
6. Mỗi câu có đúng 4 lựa chọn khác nhau.
7. Chỉ có một đáp án đúng.
8. correct_answer phải khớp chính xác một phần tử trong options.
9. Explanation giải thích ngắn gọn bằng tiếng Việt.

CHỈ TRẢ VỀ JSON HỢP LỆ, KHÔNG MARKDOWN:

{
  "title": "Tên truyện",
  "summary": "Tóm tắt truyện",
  "content": "Nội dung truyện",
  "word_count": 500,
  "estimated_minutes": 5,
  "questions": [
    {
      "question": "Câu hỏi",
      "question_type": "MULTIPLE_CHOICE",
      "options": ["A", "B", "C", "D"],
      "correct_answer": "A",
      "explanation": "Giải thích"
    }
  ]
}
`;

    // Gọi Groq trước, tự động chuyển OpenRouter nếu Groq lỗi.
    const { story, model: aiModel } = await generateWithAI(prompt);

    const content = typeof story.content === "string" ? story.content.trim() : "";
    const title = typeof story.title === "string" ? story.title.trim() : "";
    const summary = typeof story.summary === "string" ? story.summary.trim() : "";
    const questions = story.questions;

    if (
      !title ||
      !content ||
      !Array.isArray(questions) ||
      questions.length !== questionCount ||
      !questions.every(validQuestion)
    ) {
      return NextResponse.json(
        {
          error: "Truyện hoặc câu hỏi AI trả về chưa đạt yêu cầu. Dữ liệu chưa được lưu; vui lòng tạo lại.",
        },
        { status: 502 }
      );
    }

    const wordCount = content.split(/\s+/u).filter(Boolean).length;

    if (wordCount < Math.max(50, Math.round(minWords * 0.45))) {
      return NextResponse.json(
        {
          error: "Truyện AI tạo ra ngắn hơn yêu cầu. Dữ liệu chưa được lưu; vui lòng tạo lại.",
        },
        { status: 502 }
      );
    }

    const estimatedMinutes = Math.max(1, Math.round(wordCount / 90));

    client = await pool.connect();
    await client.query("BEGIN");

    const configResult = await client.query(
      `SELECT c.id FROM reading_configs c
       WHERE c.topic_id = $1
         AND c.duration_id = $2
         AND c.level_id = $3
         AND c.genre_id = $4
         AND c.question_count = $5
         AND (SELECT COUNT(*) FROM reading_config_skills x WHERE x.config_id = c.id) = cardinality($6::uuid[])
         AND NOT EXISTS (
           SELECT 1 FROM reading_config_skills x
           WHERE x.config_id = c.id
             AND NOT (x.skill_id = ANY($6::uuid[]))
         )
       ORDER BY c.created_at NULLS LAST
       LIMIT 1`,
      [topicId, durationId, levelId, genreId, questionCount, skillIds]
    );

    let configId = configResult.rows[0]?.id;

    if (!configId) {
      const insertedConfig = await client.query(
        `INSERT INTO reading_configs
          (topic_id, duration_id, level_id, genre_id, question_count)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [topicId, durationId, levelId, genreId, questionCount]
      );

      configId = insertedConfig.rows[0].id;

      for (const skillId of skillIds) {
        await client.query(
          "INSERT INTO reading_config_skills (config_id, skill_id) VALUES ($1, $2)",
          [configId, skillId]
        );
      }
    }

    const savedStory = await client.query(
      `INSERT INTO reading_stories
        (config_id, title, summary, content, word_count, estimated_minutes, ai_model, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'COMPLETED')
       RETURNING id, title, summary, content, word_count, estimated_minutes, created_at`,
      [
        configId,
        title,
        summary || null,
        content,
        wordCount,
        estimatedMinutes,
        aiModel,
      ]
    );

    const storyId = savedStory.rows[0].id;

    for (let index = 0; index < questions.length; index++) {
      const question = questions[index];

      await client.query(
        `INSERT INTO reading_questions
          (story_id, question, question_type, options, correct_answer, explanation, sort_order)
         VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)`,
        [
          storyId,
          question.question.trim(),
          question.question_type,
          JSON.stringify(question.options),
          question.correct_answer,
          question.explanation || null,
          index,
        ]
      );
    }

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      story: {
        ...savedStory.rows[0],
        topic: topic.name,
        duration: duration.name,
        level: level.name,
        genre: genre.name,
        skills: skills.map((skill) => skill.name),
      },
    });

  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {}
    }

    console.error("VIETNAMESE STORY GENERATE ERROR:", error);

    const message = error?.name === "TimeoutError"
      ? "AI phản hồi quá lâu. Vui lòng thử lại."
      : error?.message?.includes("VIETNAMESE_DATABASE_URL") ||
        error?.message?.includes("reading_")
        ? error.message
        : error?.message?.includes("GROQ_API_KEY") ||
          error?.message?.includes("OPENROUTER_API_KEY")
          ? error.message
          : "Các AI hiện đang bận. Daycon chưa lưu truyện. Vui lòng thử lại sau.";

    return NextResponse.json(
      { error: message },
      { status: 502 }
    );

  } finally {
    client?.release();
  }
}
