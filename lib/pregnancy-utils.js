// Tiện ích ngày tháng và tuổi thai dùng chung cho giao diện Mẹ Bầu.
// Mọi hàm đều kiểm tra dữ liệu đầu vào và trả về null/"" khi ngày không hợp lệ,
// để giao diện không bao giờ hiện "NaN".

const DAY_MS = 86400000;

// Nhận chuỗi "YYYY-MM-DD" (hoặc ISO có giờ) -> trả "YYYY-MM-DD" hợp lệ, ngược lại "".
export function dateOnly(value) {
  if (!value) return "";
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return "";
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const check = new Date(Date.UTC(y, m - 1, d));
  const valid =
    check.getUTCFullYear() === y &&
    check.getUTCMonth() === m - 1 &&
    check.getUTCDate() === d;
  return valid ? `${match[1]}-${match[2]}-${match[3]}` : "";
}

// Ngày hôm nay theo giờ của thiết bị người dùng, dạng "YYYY-MM-DD".
export function localDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toUtcMs(value) {
  const clean = dateOnly(value);
  if (!clean) return null;
  const [y, m, d] = clean.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(value, days) {
  const ms = toUtcMs(value);
  if (ms === null || !Number.isFinite(days)) return null;
  return new Date(ms + days * DAY_MS).toISOString().slice(0, 10);
}

// Số ngày từ ngày `from` đến ngày `to` (to - from). null nếu ngày không hợp lệ.
export function diffDays(from, to) {
  const a = toUtcMs(from);
  const b = toUtcMs(to);
  if (a === null || b === null) return null;
  return Math.round((b - a) / DAY_MS);
}

export function formatDate(value, style = "long") {
  const clean = dateOnly(value);
  if (!clean) return "Chưa cập nhật";
  const [y, m, d] = clean.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  if (style === "short") {
    return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
  }
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// Ngày dự sinh theo phương pháp LMP: ngày đầu kỳ kinh cuối + 280 ngày.
export function getDueDate(lmp) {
  return addDays(lmp, 280);
}

// Tuổi thai tính từ LMP.
// weeks/days: tuổi thai hiện tại, ví dụ 16 tuần 2 ngày.
// currentWeek: "tuần thai thứ N" đang diễn ra (= weeks + 1), khớp cách tra
// cứu bảng fetal_weekly_developments trong API.
export function getPregnancyAge(lmp, today = localDateString()) {
  const elapsed = diffDays(lmp, today);
  if (elapsed === null) return null;
  const totalDays = Math.max(0, elapsed);
  const weeks = Math.floor(totalDays / 7);
  return {
    totalDays,
    weeks,
    days: totalDays % 7,
    currentWeek: weeks + 1,
    isFuture: elapsed < 0,
  };
}

// Số ngày còn lại đến ngày dự sinh (không âm).
export function getDaysUntilDue(lmp, today = localDateString()) {
  const left = diffDays(today, getDueDate(lmp));
  return left === null ? null : Math.max(0, left);
}

// Đổi cân nặng từ database (có thể là chuỗi "55.50") sang chuỗi gọn "55.5".
export function formatWeight(value) {
  if (value === null || value === undefined || value === "") return "";
  const n = Number(value);
  return Number.isFinite(n) ? String(Math.round(n * 10) / 10) : "";
}
