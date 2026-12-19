// Dữ liệu tham chiếu cố định cho trang Mẹ Bầu (không cần database).
// Muốn bổ sung tuần/ảnh/trái cây mới: chỉ cần thêm một dòng vào các danh sách dưới đây.

// ---------------------------------------------------------------------
// 1) ẢNH THEO TUẦN THAI
// Chỉ dùng file có thật trong public/pregnancy/ (đường dẫn web bắt đầu bằng /pregnancy/).
// Hiện thư mục chỉ có baby.png và Mommy.png nên mọi tuần dùng chung 1 ảnh.
// Khi có thêm ảnh, thêm dòng mới, ví dụ: { fromWeek: 20, src: "/pregnancy/baby-20.png" }
// Mỗi dòng áp dụng từ `fromWeek` (tuổi thai tính theo tuần đã hoàn thành) trở đi.
// ---------------------------------------------------------------------
export const DEFAULT_BABY_IMAGE = "/pregnancy/baby.png";
export const DEFAULT_MOTHER_IMAGE = "/pregnancy/Mommy.png";

const BABY_IMAGES = [{ fromWeek: 0, src: DEFAULT_BABY_IMAGE }];
const MOTHER_IMAGES = [{ fromWeek: 0, src: DEFAULT_MOTHER_IMAGE }];

function pickByWeek(list, weeks, fallback) {
  if (!Number.isFinite(weeks)) return fallback;
  let found = fallback;
  for (const item of list) {
    if (weeks >= item.fromWeek) found = item.src;
  }
  return found;
}

export const getBabyImage = (weeks) => pickByWeek(BABY_IMAGES, weeks, DEFAULT_BABY_IMAGE);
export const getMotherImage = (weeks) => pickByWeek(MOTHER_IMAGES, weeks, DEFAULT_MOTHER_IMAGE);

// ---------------------------------------------------------------------
// 2) KÍCH THƯỚC BÉ SO VỚI TRÁI CÂY
// Nguồn: bảng tham khảo do chủ dự án cung cấp. Không thêm số đo ngoài bảng.
// Mỗi mốc áp dụng cho khoảng tuần [fromWeek, toWeek] (tuổi thai đã hoàn thành).
// Tuần 1–3 chưa có mốc trong bảng nên không hiển thị trái cây.
// Lưu ý emoji: Unicode không có emoji quả mơ, quả lựu, quả bưởi nên dùng
// emoji gần giống (🍑, 🍅, 🍋). Có thể đổi `icon` bất cứ lúc nào.
// ---------------------------------------------------------------------
export const FRUIT_SIZES = [
  { fromWeek: 4, toWeek: 7, milestone: "4–6 tuần", icon: "🫘", name: "Hạt mè / hạt đậu", size: "Phôi khoảng 2–7 mm" },
  { fromWeek: 8, toWeek: 9, milestone: "8 tuần", icon: "🫘", name: "Hạt đậu đen", size: "CRL khoảng 14–22 mm" },
  { fromWeek: 10, toWeek: 11, milestone: "10 tuần", icon: "🍑", name: "Quả mơ", size: "CRL khoảng 31–40 mm" },
  { fromWeek: 12, toWeek: 15, milestone: "12 tuần", icon: "🍎", name: "Quả táo / quả mận", size: "CRL khoảng 52–60 mm" },
  { fromWeek: 16, toWeek: 19, milestone: "16 tuần", icon: "🥑", name: "Quả bơ", size: "CRL khoảng 100–116 mm" },
  { fromWeek: 20, toWeek: 23, milestone: "20 tuần", icon: "🍌", name: "Chuối lớn / quả cam", size: "Khoảng 16–25 cm" },
  { fromWeek: 24, toWeek: 27, milestone: "24 tuần", icon: "🍅", name: "Quả lựu", size: "BPD khoảng 59 mm, FL khoảng 42 mm" },
  { fromWeek: 28, toWeek: 31, milestone: "28 tuần", icon: "🍋", name: "Quả bưởi", size: "Khoảng 37,6 cm" },
  { fromWeek: 32, toWeek: 35, milestone: "32 tuần", icon: "🍆", name: "Quả cà tím", size: "Khoảng 42,4 cm" },
  { fromWeek: 36, toWeek: 42, milestone: "36 tuần", icon: "🍉", name: "Quả dưa hấu", size: "Khoảng 47,4 cm" },
];

export function getFruitSize(weeks) {
  if (!Number.isFinite(weeks)) return null;
  return FRUIT_SIZES.find((item) => weeks >= item.fromWeek && weeks <= item.toWeek) || null;
}

// ---------------------------------------------------------------------
// 3) LỜI NHẮN THÂN THIỆN THEO GIAI ĐOẠN
// Chỉ là lời động viên chung, không đưa ra số đo hay khuyến nghị y khoa.
// Muốn viết riêng cho từng tuần: tách khoảng tuần ra thành nhiều dòng hơn.
// ---------------------------------------------------------------------
const BABY_MESSAGES = [
  { fromWeek: 0, text: "Hành trình của bé vừa mới bắt đầu. Mẹ hãy nghỉ ngơi và chăm sóc bản thân thật nhẹ nhàng nhé." },
  { fromWeek: 8, text: "Mỗi ngày trôi qua là thêm một bước nhỏ trên hành trình của bé. Mẹ nhớ giữ lịch khám thai theo hướng dẫn của bác sĩ nhé." },
  { fromWeek: 14, text: "Bé đang lớn lên từng ngày. Mẹ hãy dành chút thời gian trò chuyện cùng con nhé." },
  { fromWeek: 21, text: "Hành trình đã đi được một đoạn dài rồi. Mẹ cứ chậm rãi, nghe cơ thể mình và nghỉ ngơi khi cần nhé." },
  { fromWeek: 28, text: "Bé và mẹ đang cùng nhau đi những chặng đường quan trọng. Mẹ nhớ chuẩn bị tinh thần thật thoải mái nhé." },
  { fromWeek: 37, text: "Ngày gặp bé đã đến rất gần. Mẹ hãy giữ tinh thần thoải mái và liên hệ bác sĩ khi cần nhé." },
];

const MOTHER_MESSAGES = [
  { fromWeek: 0, text: "Mẹ đang làm rất tốt. Hãy lắng nghe cơ thể mình và dành thời gian nghỉ ngơi nhé." },
  { fromWeek: 8, text: "Mỗi ngày mẹ khỏe là một ngày bé thêm vui. Mẹ nhớ giữ lịch khám thai theo hướng dẫn của bác sĩ nhé." },
  { fromWeek: 14, text: "Mẹ hãy dành cho mình những khoảnh khắc thư giãn và ghi lại cảm xúc của mỗi ngày nhé." },
  { fromWeek: 21, text: "Mẹ đã đi được một chặng dài rồi. Cứ chậm rãi và đừng quên chăm sóc bản thân nhé." },
  { fromWeek: 28, text: "Những tuần này mẹ hãy ưu tiên nghỉ ngơi và hỏi bác sĩ khi có điều băn khoăn nhé." },
  { fromWeek: 37, text: "Sắp được gặp bé rồi. Mẹ hãy giữ tinh thần thoải mái và chuẩn bị mọi thứ thật chu đáo nhé." },
];

function pickMessage(list, weeks) {
  const w = Number.isFinite(weeks) ? weeks : 0;
  let text = list[0].text;
  for (const item of list) {
    if (w >= item.fromWeek) text = item.text;
  }
  return text;
}

export const getBabyMessage = (weeks) => pickMessage(BABY_MESSAGES, weeks);
export const getMotherMessage = (weeks) => pickMessage(MOTHER_MESSAGES, weeks);

// ---------------------------------------------------------------------
// 4) THỰC PHẨM THEO TUẦN (dữ liệu nằm trong bảng pregnancy_weekly_foods)
// Biểu tượng dự phòng theo nhóm khi dòng dữ liệu không có `icon`.
// ---------------------------------------------------------------------
export const FOOD_GROUP_ICONS = {
  "rau củ": "🥬",
  "trái cây": "🍓",
  "thực phẩm giàu đạm": "🍳",
  "thực phẩm giàu canxi": "🥛",
  "ngũ cốc": "🌾",
};
export const DEFAULT_FOOD_ICON = "🍽️";

export function getFoodIcon(food) {
  if (food?.icon) return food.icon;
  const key = String(food?.food_group || "").trim().toLowerCase();
  return FOOD_GROUP_ICONS[key] || DEFAULT_FOOD_ICON;
}

// Lọc thực phẩm áp dụng cho tuần thai hiện tại (tuần thứ N) rồi gom theo nhóm.
export function getFoodsForWeek(foods, week) {
  if (!Array.isArray(foods) || !Number.isFinite(week)) return [];
  return foods.filter(
    (f) => week >= Number(f.week_start) && week <= Number(f.week_end)
  );
}

export function groupFoods(foods) {
  const groups = new Map();
  for (const food of foods) {
    const key = food.food_group || "Khác";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(food);
  }
  return Array.from(groups, ([group, items]) => ({ group, items }));
}

// ---------------------------------------------------------------------
// 5) LOẠI SỰ KIỆN TRONG BẢNG LỊCH
// ---------------------------------------------------------------------
export const EVENT_CATEGORIES = {
  CHECKUP: "Khám thai",
  ULTRASOUND: "Siêu âm",
  TEST: "Xét nghiệm",
  VACCINATION: "Tiêm chủng",
  PREPARATION: "Chuẩn bị",
  OTHER: "Khác",
};

export const categoryLabel = (category) => EVENT_CATEGORIES[category] || "Sự kiện";
