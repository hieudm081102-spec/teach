-- =====================================================================
-- MẸ BẦU: thêm 2 bảng MỚI (không sửa, không xóa bảng đã có)
-- Chạy file này trong Neon SQL Editor, trên database "pregnancy".
-- An toàn khi chạy nhiều lần (IF NOT EXISTS).
--
-- 1) pregnancy_diary_entries : Nhật ký của mẹ
-- 2) pregnancy_weekly_foods  : Thực phẩm gợi ý theo tuần thai
--
-- Lưu ý: cột pregnancy_id kiểu uuid, tham chiếu pregnancy_profiles(id).
-- Nếu Neon báo lỗi "foreign key ... incompatible types" nghĩa là
-- pregnancy_profiles.id không phải uuid -> hãy gửi lại lỗi để chỉnh.
-- =====================================================================

CREATE TABLE IF NOT EXISTS pregnancy_diary_entries (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pregnancy_id  uuid NOT NULL REFERENCES pregnancy_profiles(id) ON DELETE CASCADE,
  content       text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 5000),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pregnancy_diary_pregnancy_created
  ON pregnancy_diary_entries (pregnancy_id, created_at DESC);

CREATE TABLE IF NOT EXISTS pregnancy_weekly_foods (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_start   smallint NOT NULL CHECK (week_start BETWEEN 1 AND 42),
  week_end     smallint NOT NULL CHECK (week_end BETWEEN 1 AND 42),
  food_group   varchar(60) NOT NULL,        -- ví dụ: Rau củ, Trái cây, Thực phẩm giàu đạm
  name         varchar(150) NOT NULL,       -- tên ngắn gọn, ví dụ: Cải bó xôi
  icon         varchar(16),                 -- emoji, ví dụ: 🥬
  description  text,                        -- mô tả ngắn về giá trị dinh dưỡng
  detail       text,                        -- nội dung xem thêm (không bắt buộc)
  source_note  text,                        -- nguồn tham khảo (nên điền)
  sort_order   integer NOT NULL DEFAULT 0,
  is_active    boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CHECK (week_end >= week_start)
);

CREATE INDEX IF NOT EXISTS idx_pregnancy_weekly_foods_weeks
  ON pregnancy_weekly_foods (week_start, week_end) WHERE is_active;

-- Ví dụ thêm 1 thực phẩm (BỎ DẤU -- ĐỂ DÙNG, và chỉ dùng nội dung đã được
-- xác minh từ nguồn đáng tin cậy):
-- INSERT INTO pregnancy_weekly_foods
--   (week_start, week_end, food_group, name, icon, description, source_note, sort_order)
-- VALUES
--   (1, 42, 'Rau củ', 'Tên thực phẩm', '🥬', 'Mô tả ngắn...', 'Nguồn: ...', 1);
