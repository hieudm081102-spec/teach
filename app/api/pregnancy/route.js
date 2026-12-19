
import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { authQuery } from "@/lib/auth-db";
import { pregnancyQuery } from "@/lib/pregnancy-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TABLE_MISSING = "42P01"; // Postgres: bảng chưa được tạo

// Chạy truy vấn cho dữ liệu "mở rộng" (nhật ký, thực phẩm). Nếu bảng chưa được
// tạo thì trả về danh sách rỗng, để không làm hỏng toàn bộ trang Mẹ Bầu.
async function optionalQuery(text, params) {
  try {
    const result = await pregnancyQuery(text, params);
    return { rows: result.rows, ready: true };
  } catch (error) {
    if (error?.code === TABLE_MISSING) return { rows: [], ready: false };
    throw error;
  }
}

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

const DIARY_MAX_LENGTH = 5000;
const UUID_PATTERN = /^[0-9a-f-]{36}$/i;

function jsonError(message, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

async function getUserId(request) {
  const token = request.cookies.get("daycon_session")?.value;
  if (!token) return null;

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const result = await authQuery(
    `SELECT u.id
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1
       AND s.expires_at > NOW()
     LIMIT 1`,
    [tokenHash]
  );

  return result.rowCount ? String(result.rows[0].id) : null;
}

function addDays(dateValue, days) {
  const [year, month, day] = String(dateValue)
    .slice(0, 10)
    .split("-")
    .map(Number);

  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

// Chuẩn hóa và kiểm tra ngày trước khi tính tuổi thai.
function normalizeDateOnly(value) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return value.toISOString().slice(0, 10);
  }

  if (typeof value !== "string") return null;

  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const check = new Date(Date.UTC(year, month - 1, day));

  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return `${match[1]}-${match[2]}-${match[3]}`;
}

function isDate(value) {
  return typeof value === "string" &&
    normalizeDateOnly(value) === value;
}

async function getActiveProfile(userId) {
  const result = await pregnancyQuery(
    `SELECT id, user_id, title, dating_method, last_period_date, due_date,
            conception_date, cycle_length, reference_date, status,
            created_at, updated_at
     FROM pregnancy_profiles
     WHERE user_id = $1 AND status = 'ACTIVE'
     ORDER BY created_at DESC
     LIMIT 1`,
    [userId]
  );

  return result.rows[0] || null;
}

export async function GET(request) {
  try {
    const userId = await getUserId(request);

    if (!userId) {
      return jsonError("Vui lòng đăng nhập để sử dụng Mẹ Bầu.", 401);
    }

    const profile = await getActiveProfile(userId);

    if (!profile) {
      return NextResponse.json({
        success: true,
        profile: null,
        latestWeight: null,
        weightHistory: [],
        events: [],
        milestones: [],
        fetalWeek: null,
        foods: [],
        foodsReady: true,
        diary: [],
        diaryReady: true,
      });
    }

    const [weights, events, milestones, foods, diary] = await Promise.all([
      pregnancyQuery(
        `SELECT id, weight, recorded_date, note
         FROM maternal_weights
         WHERE pregnancy_id = $1
         ORDER BY recorded_date DESC, created_at DESC
         LIMIT 30`,
        [profile.id]
      ),

      pregnancyQuery(
        `SELECT id, milestone_id, title, category, event_date, description,
                is_completed, completed_at, is_custom
         FROM pregnancy_events
         WHERE pregnancy_id = $1
         ORDER BY event_date ASC, created_at ASC`,
        [profile.id]
      ),

      pregnancyQuery(
        `SELECT id, title, category, week_start, week_end, day_offset,
                description, importance, sort_order
         FROM pregnancy_milestones
         WHERE is_active = TRUE
         ORDER BY week_start ASC, sort_order ASC`,
        []
      ),

      // Thực phẩm gợi ý: giao diện tự lọc theo tuần thai hiện tại.
      optionalQuery(
        `SELECT id, week_start, week_end, food_group, name, icon,
                description, detail, source_note, sort_order
         FROM pregnancy_weekly_foods
         WHERE is_active = TRUE
         ORDER BY food_group ASC, sort_order ASC, name ASC`,
        []
      ),

      // Nhật ký của mẹ: mới nhất lên đầu.
      optionalQuery(
        `SELECT id, content, created_at, updated_at
         FROM pregnancy_diary_entries
         WHERE pregnancy_id = $1
         ORDER BY created_at DESC
         LIMIT 200`,
        [profile.id]
      ),
    ]);

    // Lấy dữ liệu phát triển thai nhi theo tuần.
    let fetalWeek = null;

    const lmpDate = normalizeDateOnly(profile.last_period_date);

    if (lmpDate) {
      const [y, m, d] = lmpDate.split("-").map(Number);

      const lmpUtc = Date.UTC(y, m - 1, d);

      const today = new Date();

      const todayUtc = Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
      );

      const elapsedDays = Math.floor(
        (todayUtc - lmpUtc) / 86400000
      );

      // Chỉ tính khi số ngày hợp lệ.
      if (Number.isFinite(elapsedDays)) {
        const daysPregnant = Math.max(0, elapsedDays);

        const week = Math.max(
          1,
          Math.min(42, Math.floor(daysPregnant / 7) + 1)
        );

        // Đảm bảo week luôn là số nguyên hợp lệ.
        if (Number.isInteger(week)) {
          const fetal = await pregnancyQuery(
            `SELECT week, weight_min, weight_max, length_min, length_max,
                    fruit_comparison, image_url, development, mother_changes,
                    weekly_highlights, recommendations, source_note
             FROM fetal_weekly_developments
             WHERE week = $1
             LIMIT 1`,
            [week]
          );

          fetalWeek = fetal.rows[0] || null;
        }
      } else {
        console.warn(
          "Pregnancy GET: last_period_date không thể tính tuổi thai:",
          profile.last_period_date
        );
      }
    } else if (profile.last_period_date) {
      console.warn(
        "Pregnancy GET: last_period_date không hợp lệ:",
        profile.last_period_date
      );
    }

    return NextResponse.json({
      success: true,
      profile,
      latestWeight: weights.rows[0] || null,
      weightHistory: weights.rows.reverse(),
      events: events.rows,
      milestones: milestones.rows,
      fetalWeek,
      foods: foods.rows,
      foodsReady: foods.ready,
      diary: diary.rows,
      diaryReady: diary.ready,
    });

  } catch (error) {
    console.error("Pregnancy GET error:", error);

    return jsonError(
      "Không thể tải dữ liệu thai kỳ từ Neon. Hãy kiểm tra PREGNANCY_DATABASE_URL và các bảng dữ liệu.",
      500
    );
  }
}

export async function POST(request) {
  try {
    const userId = await getUserId(request);

    if (!userId) {
      return jsonError("Vui lòng đăng nhập để sử dụng Mẹ Bầu.", 401);
    }

    const body = await request.json();
    const action = body.action;

    if (action === "save-profile") {
      const lastPeriodDate = body.lastPeriodDate;

      const title = String(body.title ?? "").trim();

      const currentWeight =
        body.currentWeight === "" || body.currentWeight == null
          ? null
          : Number(body.currentWeight);

      if (!isDate(lastPeriodDate)) {
        return jsonError("Vui lòng chọn ngày đầu kỳ kinh cuối hợp lệ.");
      }

      // LMP không được ở tương lai (cho phép lệch 1 ngày do múi giờ)
      // và không quá 44 tuần (308 ngày) trước hôm nay.
      if (lastPeriodDate > addDays(todayUtc(), 1)) {
        return jsonError("Ngày đầu kỳ kinh cuối không thể ở tương lai.");
      }

      if (lastPeriodDate < addDays(todayUtc(), -309)) {
        return jsonError(
          "Ngày đầu kỳ kinh cuối quá xa (hơn 44 tuần). Vui lòng kiểm tra lại."
        );
      }

      if (title.length > 100) {
        return jsonError("Tên hồ sơ tối đa 100 ký tự.");
      }

      if (
        currentWeight !== null &&
        (
          !Number.isFinite(currentWeight) ||
          currentWeight <= 0 ||
          currentWeight > 500
        )
      ) {
        return jsonError("Cân nặng phải là số lớn hơn 0.");
      }

      // Ngày dự sinh theo LMP = ngày đầu kỳ kinh cuối + 280 ngày.
      const dueDate = addDays(lastPeriodDate, 280);

      const existing = await getActiveProfile(userId);

      let profile;

      if (existing) {
        // Giữ nguyên tên cũ nếu người dùng không gửi tên; giữ nguyên cycle_length.
        const nextTitle = title || existing.title || "Thai kỳ của tôi";

        const updated = await pregnancyQuery(
          `UPDATE pregnancy_profiles
           SET dating_method = 'LAST_PERIOD',
               title = $2,
               last_period_date = $3,
               due_date = $4,
               updated_at = NOW()
           WHERE id = $1
           RETURNING id, user_id, title, dating_method, last_period_date,
                     due_date, conception_date, cycle_length, reference_date,
                     status, created_at, updated_at`,
          [existing.id, nextTitle, lastPeriodDate, dueDate]
        );

        profile = updated.rows[0];

      } else {
        const created = await pregnancyQuery(
          `INSERT INTO pregnancy_profiles
             (user_id, title, dating_method, last_period_date, due_date, cycle_length, status)
           VALUES ($1, $2, 'LAST_PERIOD', $3, $4, 28, 'ACTIVE')
           RETURNING id, user_id, title, dating_method, last_period_date,
                     due_date, conception_date, cycle_length, reference_date,
                     status, created_at, updated_at`,
          [userId, title || "Thai kỳ của tôi", lastPeriodDate, dueDate]
        );

        profile = created.rows[0];
      }

      if (currentWeight !== null) {
        const recordedDate = isDate(body.weightDate)
          ? body.weightDate
          : todayUtc();

        await pregnancyQuery(
          `INSERT INTO maternal_weights
             (pregnancy_id, weight, recorded_date, note)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (pregnancy_id, recorded_date)
           DO UPDATE SET
             weight = EXCLUDED.weight,
             note = EXCLUDED.note`,
          [
            profile.id,
            currentWeight,
            recordedDate,
            body.weightNote || null
          ]
        );
      }

      return NextResponse.json({
        success: true,
        profile
      });
    }

    const profile = await getActiveProfile(userId);

    if (!profile) {
      return jsonError("Bạn cần tạo hồ sơ thai kỳ trước.");
    }

    if (action === "add-weight") {
      const weight = Number(body.weight);

      const recordedDate = isDate(body.recordedDate)
        ? body.recordedDate
        : null;

      if (
        !Number.isFinite(weight) ||
        weight <= 0 ||
        weight > 500
      ) {
        return jsonError("Cân nặng không hợp lệ.");
      }

      if (!recordedDate) {
        return jsonError("Vui lòng chọn ngày ghi nhận.");
      }

      const result = await pregnancyQuery(
        `INSERT INTO maternal_weights
           (pregnancy_id, weight, recorded_date, note)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (pregnancy_id, recorded_date)
         DO UPDATE SET
           weight = EXCLUDED.weight,
           note = EXCLUDED.note
         RETURNING id, weight, recorded_date, note`,
        [
          profile.id,
          weight,
          recordedDate,
          body.note || null
        ]
      );

      return NextResponse.json({
        success: true,
        weight: result.rows[0]
      });
    }

    if (action === "add-event") {
      const title = String(body.title || "").trim();
      const eventDate = body.eventDate;

      if (!title || title.length > 255) {
        return jsonError(
          "Tên sự kiện không được để trống và tối đa 255 ký tự."
        );
      }

      if (!isDate(eventDate)) {
        return jsonError("Ngày sự kiện không hợp lệ.");
      }

      const result = await pregnancyQuery(
        `INSERT INTO pregnancy_events
           (pregnancy_id, title, category, event_date, description, is_custom)
         VALUES ($1, $2, $3, $4, $5, TRUE)
         RETURNING id, title, category, event_date, description,
                   is_completed, completed_at, is_custom`,
        [
          profile.id,
          title,
          body.category || "OTHER",
          eventDate,
          body.description || null
        ]
      );

      return NextResponse.json({
        success: true,
        event: result.rows[0]
      });
    }

    if (action === "toggle-event") {
      if (!/^[0-9a-f-]{36}$/i.test(String(body.eventId || ""))) {
        return jsonError("Sự kiện không hợp lệ.");
      }

      const result = await pregnancyQuery(
        `UPDATE pregnancy_events e
         SET is_completed = NOT e.is_completed,
             completed_at = CASE
               WHEN NOT e.is_completed THEN NOW()
               ELSE NULL
             END,
             updated_at = NOW()
         FROM pregnancy_profiles p
         WHERE e.id = $1
           AND e.pregnancy_id = p.id
           AND p.user_id = $2
         RETURNING e.id, e.is_completed, e.completed_at`,
        [body.eventId, userId]
      );

      if (!result.rowCount) {
        return jsonError("Không tìm thấy sự kiện.", 404);
      }

      return NextResponse.json({
        success: true,
        event: result.rows[0]
      });
    }

    if (action === "delete-event") {
      if (!/^[0-9a-f-]{36}$/i.test(String(body.eventId || ""))) {
        return jsonError("Sự kiện không hợp lệ.");
      }

      const result = await pregnancyQuery(
        `DELETE FROM pregnancy_events e
         USING pregnancy_profiles p
         WHERE e.id = $1
           AND e.pregnancy_id = p.id
           AND p.user_id = $2
           AND e.is_custom = TRUE
         RETURNING e.id`,
        [body.eventId, userId]
      );

      if (!result.rowCount) {
        return jsonError("Không thể xóa sự kiện này.", 404);
      }

      return NextResponse.json({ success: true });
    }

    // ---------- NHẬT KÝ CỦA MẸ ----------
    if (action === "add-diary") {
      const content = String(body.content ?? "").trim();

      if (!content) {
        return jsonError("Nội dung nhật ký không được để trống.");
      }

      if (content.length > DIARY_MAX_LENGTH) {
        return jsonError(`Nhật ký tối đa ${DIARY_MAX_LENGTH} ký tự.`);
      }

      const result = await pregnancyQuery(
        `INSERT INTO pregnancy_diary_entries (pregnancy_id, content)
         VALUES ($1, $2)
         RETURNING id, content, created_at, updated_at`,
        [profile.id, content]
      );

      return NextResponse.json({ success: true, entry: result.rows[0] });
    }

    if (action === "update-diary") {
      const content = String(body.content ?? "").trim();

      if (!UUID_PATTERN.test(String(body.entryId || ""))) {
        return jsonError("Nhật ký không hợp lệ.");
      }

      if (!content) {
        return jsonError("Nội dung nhật ký không được để trống.");
      }

      if (content.length > DIARY_MAX_LENGTH) {
        return jsonError(`Nhật ký tối đa ${DIARY_MAX_LENGTH} ký tự.`);
      }

      // Chỉ sửa được nhật ký thuộc hồ sơ thai kỳ của chính người dùng.
      const result = await pregnancyQuery(
        `UPDATE pregnancy_diary_entries d
         SET content = $3, updated_at = NOW()
         FROM pregnancy_profiles p
         WHERE d.id = $1
           AND d.pregnancy_id = p.id
           AND p.user_id = $2
         RETURNING d.id, d.content, d.created_at, d.updated_at`,
        [body.entryId, userId, content]
      );

      if (!result.rowCount) {
        return jsonError("Không tìm thấy nhật ký.", 404);
      }

      return NextResponse.json({ success: true, entry: result.rows[0] });
    }

    if (action === "delete-diary") {
      if (!UUID_PATTERN.test(String(body.entryId || ""))) {
        return jsonError("Nhật ký không hợp lệ.");
      }

      const result = await pregnancyQuery(
        `DELETE FROM pregnancy_diary_entries d
         USING pregnancy_profiles p
         WHERE d.id = $1
           AND d.pregnancy_id = p.id
           AND p.user_id = $2
         RETURNING d.id`,
        [body.entryId, userId]
      );

      if (!result.rowCount) {
        return jsonError("Không tìm thấy nhật ký.", 404);
      }

      return NextResponse.json({ success: true });
    }

    return jsonError("Thao tác không được hỗ trợ.");

  } catch (error) {
    console.error("Pregnancy POST error:", error);

    if (error?.code === TABLE_MISSING) {
      return jsonError(
        "Bảng nhật ký chưa được tạo trong database. Hãy chạy file prisma/migrations/202612190001_pregnancy_diary_foods/migration.sql trên Neon.",
        500
      );
    }

    return jsonError(
      "Không thể lưu dữ liệu thai kỳ vào Neon. Vui lòng thử lại.",
      500
    );
  }
}
