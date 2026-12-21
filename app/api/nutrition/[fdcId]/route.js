
export async function GET(request, { params }) {
  try {
    const { fdcId } = await params;

    if (!/^\d+$/.test(fdcId)) {
      return Response.json(
        { error: "Mã thực phẩm không hợp lệ." },
        { status: 400 }
      );
    }

    const apiKey = process.env.USDA_API_KEY;

    if (!apiKey) {
      return Response.json(
        { error: "Chưa cấu hình USDA API Key." },
        { status: 500 }
      );
    }

    const response = await fetch(
      `https://api.nal.usda.gov/fdc/v1/food/${fdcId}?api_key=${encodeURIComponent(apiKey)}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      return Response.json(
        { error: "Không tìm thấy thông tin thực phẩm." },
        { status: response.status === 429 ? 429 : 502 }
      );
    }

    const food = await response.json();

    const nutrients = (food.foodNutrients || [])
      .map((item) => ({
        name: item.nutrient?.name,
        amount: item.amount,
        unit: item.nutrient?.unitName,
      }))
      .filter(
        (item) =>
          item.name &&
          item.amount !== null &&
          item.amount !== undefined
      );

    return Response.json({
      fdcId: food.fdcId,
      description: food.description,
      dataType: food.dataType,
      foodCategory: food.foodCategory?.description || null,
      nutrients,
    });

  } catch (error) {
    console.error("Nutrition detail error:", error);

    return Response.json(
      { error: "Không thể tải chi tiết thực phẩm." },
      { status: 500 }
    );
  }
}
