import { NextResponse } from "next/server";
import { getMathPool, getSessionUser } from "@/lib/math-db";

export const runtime = "nodejs";

const TYPES = ["FOCUS", "SHORT_BREAK", "LONG_BREAK"];
const LIMITS = {
  focus_minutes: [1, 180],
  short_break_minutes: [1, 60],
  long_break_minutes: [1, 120],
  cycles_before_long_break: [1, 12],
};
const FLAGS = ["auto_start_break", "auto_start_focus", "sound_enabled"];

const json = (body, status = 200) => NextResponse.json(body, { status });
const int = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

function handle(fn) {
  return async (request) => {
    try {
      const user = await getSessionUser(request);
      if (!user) return json({ error: "Đăng nhập để lưu phiên Pomodoro." }, 401);
      return await fn(user, request);
    } catch (error) {
      console.error("Pomodoro API error:", error);
      return json({ error: "Không lưu được dữ liệu Pomodoro." }, 500);
    }
  };
}

export const GET = handle(async (user) => {
  const { rows } = await getMathPool().query(
    `SELECT focus_minutes, short_break_minutes, long_break_minutes, cycles_before_long_break,
            auto_start_break, auto_start_focus, sound_enabled
       FROM pomodoro_settings WHERE user_id = $1 LIMIT 1`,
    [user.id]
  );
  return json({ userId: String(user.id), settings: rows[0] || null });
});

export const PUT = handle(async (user, request) => {
  const body = (await request.json().catch(() => null)) || {};
  const valid =
    Object.entries(LIMITS).every(([k, [min, max]]) => int(body[k], min, max)) &&
    FLAGS.every((k) => typeof body[k] === "boolean");
  if (!valid) return json({ error: "Cài đặt không hợp lệ." }, 400);

  const keys = [...Object.keys(LIMITS), ...FLAGS];
  const values = [user.id, ...keys.map((k) => body[k])];
  const pool = getMathPool();
  // Không dùng ON CONFLICT vì không chắc user_id có ràng buộc UNIQUE.
  const updated = await pool.query(
    `UPDATE pomodoro_settings SET ${keys.map((k, i) => `${k} = $${i + 2}`).join(", ")}, updated_at = NOW()
      WHERE user_id = $1`,
    values
  );
  if (!updated.rowCount) {
    await pool.query(
      `INSERT INTO pomodoro_settings (user_id, ${keys.join(", ")}, updated_at)
       VALUES (${values.map((_, i) => `$${i + 1}`).join(", ")}, NOW())`,
      values
    );
  }
  return json({ ok: true });
});

// Bắt đầu phiên mới
export const POST = handle(async (user, request) => {
  const { type, plannedMinutes, cycle } = (await request.json().catch(() => null)) || {};
  if (!TYPES.includes(type) || !int(plannedMinutes, 1, 180) || !int(cycle, 1, 1000)) {
    return json({ error: "Phiên không hợp lệ." }, 400);
  }
  const client = await getMathPool().connect();
  try {
    await client.query("BEGIN");
    // Khóa theo user để hai tab không tạo hai phiên IN_PROGRESS.
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`pomodoro:${user.id}`]);
    await client.query(
      `UPDATE pomodoro_sessions SET status = 'INTERRUPTED', ended_at = NOW()
        WHERE user_id = $1 AND status = 'IN_PROGRESS'`,
      [user.id]
    );
    const { rows } = await client.query(
      `INSERT INTO pomodoro_sessions
         (user_id, session_type, planned_minutes, actual_seconds, cycle_number, status, started_at)
       VALUES ($1, $2, $3, 0, $4, 'IN_PROGRESS', NOW()) RETURNING id`,
      [user.id, type, plannedMinutes, cycle]
    );
    await client.query("COMMIT");
    return json({ id: String(rows[0].id) }, 201);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});

// Tạm dừng (IN_PROGRESS), hoàn thành hoặc gián đoạn
export const PATCH = handle(async (user, request) => {
  const { id, status, actualSeconds, endedAt } = (await request.json().catch(() => null)) || {};
  if (!id || !["IN_PROGRESS", "COMPLETED", "INTERRUPTED"].includes(status) || !int(actualSeconds, 0, 86400)) {
    return json({ error: "Dữ liệu không hợp lệ." }, 400);
  }
  const ended = status === "IN_PROGRESS" ? null : new Date(Number(endedAt) || Date.now());
  const { rowCount } = await getMathPool().query(
    `UPDATE pomodoro_sessions
        SET status = $3::text,
            actual_seconds = LEAST($4::int, planned_minutes * 60),
            ended_at = CASE WHEN $5::timestamptz IS NULL THEN NULL
                            ELSE GREATEST(started_at, $5::timestamptz) END
      WHERE id = $1 AND user_id = $2 AND status = 'IN_PROGRESS'`,
    [id, user.id, status, actualSeconds, ended]
  );
  return json({ updated: rowCount });
});
