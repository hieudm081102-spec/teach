import { getFoodIndex } from "../../../../lib/nutrition/foodiecrisp";
import { getFoodSafetyIndex, matchFoodSafety, serializeFoodSafety } from "../../../../lib/nutrition/food-database";
import { getFoodSearchTerms, normalizeFoodText } from "../../../../lib/nutrition/food-translations";

export const runtime = "nodejs";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") || "").trim();
    if (query.length < 2) return Response.json({ error: "Vui lòng nhập ít nhất 2 ký tự." }, { status: 400 });
    if (query.length > 100) return Response.json({ error: "Từ khóa tìm kiếm quá dài." }, { status: 400 });

    const { normalized, translated } = getFoodSearchTerms(query);
    const [index, databaseFoods] = await Promise.all([getFoodIndex(), getFoodSafetyIndex()]);
    const ranked = [];

    for (const food of index) {
      const name = normalizeFoodText(food.name || "");
      const slug = normalizeFoodText(food.slug || "");
      let score = 0;
      if (name === normalized || slug === normalized) score = 500;
      else if (translated.some((term) => name === term || slug === term)) score = 400;
      else if (name.startsWith(normalized) || slug.startsWith(normalized)) score = 300;
      else if (translated.some((term) => name.startsWith(term) || name.includes(term))) score = 250;
      else if (name.includes(normalized) || slug.includes(normalized)) score = 200;
      else if (translated.some((term) => name.includes(term))) score = 150;
      if (score > 0) ranked.push({ food, score });
    }

    ranked.sort((a, b) => b.score - a.score || String(a.food.name).localeCompare(String(b.food.name)));
    const foods = ranked.slice(0, 20).map(({ food, score }) => {
      const safetyFood = matchFoodSafety(food, databaseFoods);
      return {
        slug: food.slug,
        description: food.name,
        foodCategory: food.category || null,
        dataType: "FoodieCrisp · USDA",
        nutrients: [
          ...(food.kcal !== undefined && food.kcal !== null ? [{ name: "Năng lượng", amount: food.kcal, unit: "kcal" }] : []),
          ...(food.protein !== undefined && food.protein !== null ? [{ name: "Protein", amount: food.protein, unit: "g" }] : []),
        ],
        ...serializeFoodSafety(safetyFood),
        matchScore: score,
      };
    });

    return Response.json({ totalHits: ranked.length, foods });
  } catch (error) {
    console.error("[nutrition/search] error:", { name: error?.name, message: error?.message });
    const timeout = error?.name === "TimeoutError" || error?.name === "AbortError";
    const databaseError = /PREGNANCY_DATABASE_URL|relation \"foods\" does not exist|connect/i.test(error?.message || "");
    return Response.json({
      error: databaseError
        ? "Không thể đọc bảng foods trong database pregnancy. Hãy kiểm tra PREGNANCY_DATABASE_URL và các bảng foods, food_nutrients, nutrients trên Neon."
        : timeout ? "FoodieCrisp phản hồi quá lâu. Vui lòng thử lại." : "Không thể tìm kiếm thực phẩm lúc này. Vui lòng thử lại sau.",
    }, { status: databaseError ? 503 : timeout ? 504 : 502 });
  }
}
