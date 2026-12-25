This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.


## Luồng luyện tập bóng đá theo Level

Giao diện hiện đi theo luồng: **Kỹ năng → Level (LV1, LV2, ...) → Bài tập**. Danh sách kỹ năng lấy từ `skills`; level lấy từ `skill_levels`; bài tập lấy từ `exercises.level_id` và chỉ hiển thị bài đã xuất bản (`is_published = true`). Các bài được sắp xếp theo `sort_order`.

### Cập nhật database hiện có

Chạy nội dung file `prisma/migrations/202612140001_skill_levels/migration.sql` trong SQL Editor của PostgreSQL trước khi dùng luồng Level. Migration tạo `skill_levels` và thêm `exercises.level_id` nếu chưa có; không xóa dữ liệu bài tập cũ. Sau đó:

1. Tạo các level cho từng kỹ năng trong bảng `skill_levels` (mỗi kỹ năng có bộ level riêng).
2. Gán `exercises.level_id` cho từng bài tập tương ứng.
3. Đặt `skill_levels.is_active = true` cho level cần hiển thị và `exercises.is_published = true` cho bài tập muốn xuất bản.
4. Đặt `sort_order` để xác định thứ tự level và bài tập.

Ví dụ tạo level (thay `SKILL_ID` bằng ID thực tế lấy từ bảng `skills`):

```sql
INSERT INTO skill_levels (skill_id, name, sort_order, is_active)
VALUES
  ('SKILL_ID', 'LV1', 1, TRUE),
  ('SKILL_ID', 'LV2', 2, TRUE),
  ('SKILL_ID', 'LV3', 3, TRUE);
```

Đường dẫn ảnh/GIF/video trong `exercise_media.media_url` cần trỏ tới đường dẫn public hợp lệ, ví dụ `/media/sport/football/beginner/ball-familiarization/lv1/toe-tap.gif`. Thư mục `public/media` phải được đưa vào bản deploy để Vercel phục vụ các file này.

**Lưu ý:** repository hiện dùng truy vấn PostgreSQL trực tiếp qua `pg` trong `lib/db.js`; `prisma/schema.prisma` trong bản ZIP chưa khai báo model. Vì vậy, phần cập nhật database ở trên là SQL migration chạy trực tiếp, không yêu cầu generate Prisma Client.


## Chủ đề Học Tập – Toán lớp 2

- Điều hướng Học Tập: `/hoctap`; Toán học: `/hoctap/toan-hoc`; Tiếng Việt: `/hoctap/tieng-viet` (Tạo Truyện bằng AI). Tiếng Anh vẫn là trang giới thiệu Coming Soon.
- Thêm `MATH_DATABASE_URL` trỏ tới database Neon `math`. Không thay đổi `DATABASE_URL`, `AUTH_DATABASE_URL` hoặc `PREGNANCY_DATABASE_URL`.
- API tạo đề: `POST /api/math/worksheets`; tải đề: `GET /api/math/worksheets/[id]`; nộp/chấm bài: `POST /api/math/worksheets/[id]/submit`; xem lần làm gần nhất: `GET /api/math/worksheets/[id]/result`.
- Module sử dụng các bảng có sẵn `math_worksheets`, `math_questions`, `math_attempts`; không chạy migration và không sửa schema. Các bảng Pomodoro nếu có trong database không bị tác động.
- API xác thực session bằng cookie `daycon_session` và bảng `sessions/users` của hệ thống đăng nhập hiện tại. Đáp án và lời giải chỉ được trả về sau khi nộp bài.
- Cấu hình `MATH_DATABASE_URL` trong `.env.local` khi chạy local và trong Vercel Project Settings → Environment Variables khi deploy. Không commit connection string thật lên GitHub.

## Chủ đề Mẹ Bầu

Trang Mẹ Bầu được đặt tại `/mebau`, gồm ba tab Bé, Mẹ và Bảng Lịch. Dữ liệu thai kỳ được đọc/ghi qua API `/api/pregnancy`.

Cấu hình biến môi trường:
- `DATABASE_URL` và `DIRECT_URL`: giữ nguyên kết nối cơ sở dữ liệu Daycon `teach` đang dùng.
- `AUTH_DATABASE_URL`: giữ nguyên kết nối xác thực tài khoản hiện tại.
- `PREGNANCY_DATABASE_URL`: thêm connection string của cơ sở dữ liệu Neon riêng tên `pregnancy`.

Thêm `PREGNANCY_DATABASE_URL` trong `.env.local` khi chạy máy cá nhân và trong Vercel Project Settings → Environment Variables khi deploy. Không đưa connection string thật lên GitHub.

Trang Mẹ Bầu sử dụng các bảng đã có trong database `pregnancy`: `pregnancy_profiles`, `maternal_weights`, `pregnancy_events`, `pregnancy_milestones` và `fetal_weekly_developments`. Không chạy migration tạo lại các bảng này. `pregnancy_profiles.user_id` được liên kết với ID tài khoản đang đăng nhập của Daycon; API kiểm tra session hiện tại trước khi đọc/ghi dữ liệu.

### Mẹ Bầu: nhật ký, thực phẩm theo tuần và cách bổ sung dữ liệu

- **Bảng mới (chạy 1 lần trên Neon, database `pregnancy`)**: `prisma/migrations/202612190001_pregnancy_diary_foods/migration.sql` tạo `pregnancy_diary_entries` (Nhật ký của mẹ) và `pregnancy_weekly_foods` (thực phẩm gợi ý theo tuần). File chỉ dùng `CREATE ... IF NOT EXISTS`, không sửa/xóa bảng cũ. Chưa chạy file này thì trang vẫn hoạt động, riêng nhật ký sẽ báo "chưa được cài đặt" và mục thực phẩm hiện "chưa có dữ liệu".
- **Kiểm tra schema thật (chỉ đọc)**: `node scripts/check-pregnancy-db.mjs`.
- **Ảnh theo tuần thai**: thêm ảnh vào `public/pregnancy/` rồi khai báo ở `lib/pregnancy-content.js` (`BABY_IMAGES`, `MOTHER_IMAGES`). Hiện chỉ có `baby.png` và `Mommy.png` nên mọi tuần dùng chung 1 ảnh.
- **Bảng kích thước bé/trái cây**: `FRUIT_SIZES` trong `lib/pregnancy-content.js`, mỗi mốc áp dụng cho một khoảng tuần rõ ràng.
- **Thực phẩm theo tuần**: thêm dòng vào bảng `pregnancy_weekly_foods` (`week_start`–`week_end`, `food_group`, `name`, `icon`, `description`...). Khung vuốt ngang và phần "Thực phẩm nên ăn" dùng chung một nguồn dữ liệu này.
- **Ngày dự sinh** = ngày đầu kỳ kinh cuối (LMP) + 280 ngày. Cột `DATE` của database `pregnancy` được đọc dưới dạng chuỗi `YYYY-MM-DD` để không bị lệch ngày theo múi giờ.


## Chủ đề Học Tập – Tiếng Việt / Tạo Truyện

- Thêm `VIETNAMESE_DATABASE_URL` trỏ tới database Neon `Vietnamese`. Giữ nguyên `DATABASE_URL`, `AUTH_DATABASE_URL`, `MATH_DATABASE_URL` và các kết nối khác.
- Cần có `GEMINI_API_KEY` ở phía server (đang dùng chung key với chức năng tạo bài Toán). Có thể đặt `GEMINI_MODEL` để chọn model Gemini; mặc định theo model đang dùng trong API tạo Toán của dự án.
- API cấu hình: `GET /api/vietnamese/reading-config` đọc các bảng `reading_topics`, `reading_durations`, `reading_levels`, `reading_genres`, `reading_skills` và lấy các giá trị `question_count` đang có trong `reading_configs`.
- API tạo truyện: `POST /api/vietnamese/generate-story`; API đọc lại truyện đã lưu: `GET /api/vietnamese/stories/[id]`. Tạo truyện yêu cầu đăng nhập Daycon bằng session hiện tại.
- Dữ liệu được lưu vào `reading_configs`, `reading_config_skills`, `reading_stories`, `reading_questions`. Các lựa chọn chủ đề/thể loại/trình độ/kỹ năng lấy trực tiếp từ database; không thêm bảng/cột. Vì schema hiện tại không có cột lưu chủ đề tự do hoặc thể loại tự nhập, giao diện dùng chủ đề có sẵn và một ô gợi ý thêm (chỉ dùng làm ngữ cảnh sáng tác, không lưu thành cột riêng); không có lựa chọn thể loại `KHÁC`.
- Số lượng câu hỏi chỉ hiển thị những giá trị đang tồn tại trong `reading_configs`; API cũng kiểm tra lại trước khi tạo.
- Thêm `VIETNAMESE_DATABASE_URL` vào `.env.local` khi chạy local và Vercel Project Settings → Environment Variables khi deploy. Không commit connection string hoặc API key lên GitHub. Không cần chạy migration và không chỉnh `prisma/schema.prisma`.
