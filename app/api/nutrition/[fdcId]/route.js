import { getFoodBySlug, getNutrientDefinitions } from "../../../../lib/nutrition/foodiecrisp";
import { getFoodNutrients, getFoodSafetyIndex, matchFoodSafety, serializeFoodSafety } from "../../../../lib/nutrition/food-database";

export const runtime = "nodejs";

export async function GET(request, { params }) {
  try {
    const { fdcId: slug } = await params;
    if (!/^[a-z0-9-]+$/i.test(slug || "")) return Response.json({ error: "Mã thực phẩm không hợp lệ." }, { status: 400 });

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || "";
    if (!/^[a-z0-9-]+$/i.test(category)) return Response.json({ error: "Thiếu hoặc sai nhóm thực phẩm." }, { status: 400 });

    const [food, definitions, databaseFoods] = await Promise.all([
      getFoodBySlug(slug, category),
      getNutrientDefinitions(),
      getFoodSafetyIndex(),
    ]);
    if (!food) return Response.json({ error: "Không tìm thấy thông tin thực phẩm." }, { status: 404 });

    const safetyFood = matchFoodSafety(food, databaseFoods);
    const databaseNutrients = safetyFood ? await getFoodNutrients(safetyFood.id) : [];
    const per100g = food.per100g && typeof food.per100g === "object" ? food.per100g : {};
    const nutrients = definitions
      .filter((item) => Object.prototype.hasOwnProperty.call(per100g, item.key) && per100g[item.key] !== null && per100g[item.key] !== undefined)
      .map((item) => ({ name: item.name, amount: per100g[item.key], unit: item.unit }))
      .filter((item) => typeof item.amount === "number" && Number.isFinite(item.amount));

    return Response.json({
      slug: food.slug,
      description: food.name,
      foodCategory: food.category || category,
      dataType: food.source || "FoodieCrisp · USDA",
      basis: "100 g",
      nutrients,
      databaseNutrients,
      ...serializeFoodSafety(safetyFood),
      servings: Array.isArray(food.servings) ? food.servings : [],
      source: "FoodieCrisp.com and USDA FoodData Central; đánh giá an toàn từ database Daycon.",
    });
  } catch (error) {
    console.error("[nutrition/detail] error:", { name: error?.name, message: error?.message });
    const timeout = error?.name === "TimeoutError" || error?.name === "AbortError";
    const databaseError = /PREGNANCY_DATABASE_URL|relation \"foods\" does not exist|connect/i.test(error?.message || "");
    return Response.json({
      error: databaseError
        ? "Không thể đọc dữ liệu đánh giá thực phẩm từ database pregnancy. Hãy kiểm tra kết nối Neon."
        : timeout ? "FoodieCrisp phản hồi quá lâu. Vui lòng thử lại." : "Không thể tải chi tiết thực phẩm.",
    }, { status: databaseError ? 503 : timeout ? 504 : 502 });
  }
}
