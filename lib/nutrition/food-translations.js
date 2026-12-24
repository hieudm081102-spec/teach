// Từ điển tên thực phẩm Việt - Anh. Có thể mở rộng dần mà không sửa logic tìm kiếm.
// Mỗi khóa được chuẩn hóa không dấu; các giá trị là tên/biến thể có trong FoodieCrisp.
export const FOOD_TRANSLATIONS = {
  chuoi: ["banana"],
  "chuoi tay": ["banana"],
  "chuoi gia": ["plantain"],
  "trung ga": ["egg", "chicken egg", "whole egg"],
  "trung vit": ["duck egg"],
  trung: ["egg"],
  "thit bo": ["beef"],
  bo: ["beef"],
  "thit ga": ["chicken"],
  "ga ta": ["chicken"],
  "thit heo": ["pork"],
  "thit lon": ["pork"],
  "ca hoi": ["salmon"],
  "ca ngu": ["tuna"],
  "ca thu": ["mackerel"],
  "tom": ["shrimp"],
  "tom su": ["shrimp"],
  "khoai lang": ["sweet potato"],
  "khoai tay": ["potato"],
  "com trang": ["white rice", "rice"],
  "gao trang": ["white rice", "rice"],
  "rau muong": ["water spinach"],
  "rau den": ["amaranth leaves"],
  "rau cai": ["mustard greens", "Chinese cabbage"],
  "cai bo xoi": ["spinach"],
  "cai bap": ["cabbage"],
  "ca chua": ["tomato"],
  "dua hau": ["watermelon"],
  "du du": ["papaya"],
  xoai: ["mango"],
  cam: ["orange"],
  buoi: ["pomelo", "grapefruit"],
  tao: ["apple"],
  le: ["pear"],
  sua: ["milk"],
  "sua tuoi": ["whole milk", "milk"],
  "sua chua": ["yogurt"],
  "dau phong": ["peanut"],
  "lac": ["peanut"],
  "hat dieu": ["cashew"],
  "hat oc cho": ["walnut"],
  "banh mi": ["bread"],
  "yen mach": ["oats"],
};

export function normalizeFoodText(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function getFoodSearchTerms(query) {
  const normalized = normalizeFoodText(query);
  const translated = FOOD_TRANSLATIONS[normalized] || [];
  return { normalized, translated: translated.map(normalizeFoodText) };
}
