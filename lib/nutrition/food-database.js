import "server-only";
import { pregnancyQuery } from "../pregnancy-db";
import { getFoodSearchTerms, normalizeFoodText } from "./food-translations";

/**
 * Đọc đánh giá an toàn từ database pregnancy hiện có.
 * Không tạo bảng mới và không tự suy đoán trạng thái nếu không khớp chắc chắn.
 */
export async function getFoodSafetyIndex() {
  const result = await pregnancyQuery(
    `SELECT id, name, category, description, safety_status,
            safety_note, preparation_note, image_url
     FROM foods
     ORDER BY name ASC`
  );
  return result.rows;
}

function getAliases(name) {
  const normalized = normalizeFoodText(name || "");
  const { translated } = getFoodSearchTerms(name || "");
  return [...new Set([normalized, ...translated].filter(Boolean))];
}

/** Match bảo thủ: chỉ dùng tên chính xác hoặc tên tương đương trong từ điển. */
export function matchFoodSafety(apiFood, databaseFoods) {
  const apiName = normalizeFoodText(apiFood?.name || "");
  if (!apiName) return null;

  const matches = [];
  for (const dbFood of databaseFoods || []) {
    const aliases = getAliases(dbFood.name);
    let score = 0;
    if (aliases.includes(apiName)) score = 100;
    else if (aliases.some((alias) => alias && (apiName.startsWith(`${alias} `) || apiName.startsWith(`${alias},`)))) score = 80;
    else if (aliases.some((alias) => alias && new RegExp(`(^| )${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`).test(apiName))) score = 70;
    else if (aliases.some((alias) => alias && (alias.startsWith(`${apiName} `) || alias.startsWith(`${apiName},`)))) score = 65;
    if (score) matches.push({ food: dbFood, score });
  }

  if (!matches.length) return null;
  matches.sort((a, b) => b.score - a.score);
  const best = matches.filter((item) => item.score === matches[0].score);
  // Nếu nhiều dòng cùng mức khớp nhưng có đánh giá khác nhau, không tự chọn.
  const statuses = new Set(best.map((item) => item.food.safety_status));
  if (statuses.size > 1) return null;
  return best[0].food;
}

export async function getFoodNutrients(foodId) {
  if (!foodId) return [];
  const result = await pregnancyQuery(
    `SELECT n.name, n.unit, n.description,
            fn.amount, fn.serving_size, fn.serving_unit
     FROM food_nutrients fn
     INNER JOIN nutrients n ON n.id = fn.nutrient_id
     WHERE fn.food_id = $1
     ORDER BY n.name ASC`,
    [foodId]
  );
  return result.rows.map((row) => ({
    name: row.name,
    unit: row.unit || row.serving_unit || "",
    amount: row.amount === null ? null : Number(row.amount),
    servingSize: row.serving_size === null ? null : Number(row.serving_size),
    servingUnit: row.serving_unit || null,
    description: row.description || null,
  }));
}

export function serializeFoodSafety(food) {
  if (!food) {
    return {
      safetyStatus: null,
      safetyLabel: "Chưa có đánh giá trong Daycon",
      safetyNote: null,
      preparationNote: null,
      databaseFoodId: null,
      databaseFoodName: null,
      databaseCategory: null,
      databaseDescription: null,
      imageUrl: null,
    };
  }

  const labels = {
    SUITABLE: "Có thể ăn",
    CAUTION: "Nên hạn chế / cần lưu ý",
    AVOID: "Không nên ăn",
  };
  const status = ["SUITABLE", "CAUTION", "AVOID"].includes(food.safety_status)
    ? food.safety_status
    : null;

  return {
    safetyStatus: status,
    safetyLabel: status ? labels[status] : "Chưa có đánh giá trong Daycon",
    safetyNote: food.safety_note || null,
    preparationNote: food.preparation_note || null,
    databaseFoodId: food.id,
    databaseFoodName: food.name,
    databaseCategory: food.category || null,
    databaseDescription: food.description || null,
    imageUrl: food.image_url || null,
  };
}
