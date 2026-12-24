const BASE = "https://foodiecrisp.com/api/v1";
const CACHE_SECONDS = 60 * 60 * 24;

async function fetchFoodieJson(path) {
  const response = await fetch(`${BASE}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: CACHE_SECONDS },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const error = new Error(`FoodieCrisp phản hồi HTTP ${response.status}.`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

export async function getFoodIndex() {
  const data = await fetchFoodieJson("/foods.json");
  if (!Array.isArray(data.foods)) throw new Error("FoodieCrisp không trả về danh sách foods hợp lệ.");
  return data.foods;
}

export async function getNutrientDefinitions() {
  const data = await fetchFoodieJson("/nutrients.json");
  if (!Array.isArray(data.nutrients)) throw new Error("FoodieCrisp không trả về danh sách nutrients hợp lệ.");
  return data.nutrients;
}

export async function getFoodBySlug(slug, category) {
  if (!/^[a-z0-9-]+$/i.test(slug || "")) return null;
  if (!/^[a-z0-9-]+$/i.test(category || "")) return null;
  const data = await fetchFoodieJson(`/foods/${encodeURIComponent(category)}.json`);
  if (!Array.isArray(data.foods)) throw new Error("Dữ liệu nhóm thực phẩm không hợp lệ.");
  return data.foods.find((food) => food.slug === slug) || null;
}
