-- Daycon: thêm level riêng cho từng kỹ năng.
-- Migration này không xóa/sửa nội dung bài tập hiện có.

CREATE TABLE IF NOT EXISTS skill_levels (
  id BIGSERIAL PRIMARY KEY,
  skill_id TEXT NOT NULL,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS skill_levels_skill_active_order_idx
  ON skill_levels (skill_id, is_active, sort_order, id);

ALTER TABLE exercises
  ADD COLUMN IF NOT EXISTS level_id BIGINT;

CREATE INDEX IF NOT EXISTS exercises_level_published_order_idx
  ON exercises (level_id, is_published, sort_order);

COMMENT ON TABLE skill_levels IS 'Các cấp độ luyện tập riêng của từng kỹ năng Daycon';
COMMENT ON COLUMN exercises.level_id IS 'Level chứa bài tập; bài tập được sắp xếp bằng sort_order';

-- Sau khi tạo level, gán level_id cho từng bài tập trong trang quản trị/database.
-- Không tự động chuyển dữ liệu từ exercise_skills để tránh gán nhầm bài tập vào level.
