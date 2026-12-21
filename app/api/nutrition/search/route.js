
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim();

    if (!query || query.length < 2) {
      return Response.json(
        { error: "Vui lòng nhập tên thực phẩm." },
        { status: 400 }
      );
    }

    if (query.length > 100) {
      return Response.json(
        { error: "Từ khóa tìm kiếm quá dài." },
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
      `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query,
          pageSize: 15,
          pageNumber: 1,
        }),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      console.error("USDA search error:", response.status);

      return Response.json(
        { error: "Không thể tìm kiếm thực phẩm lúc này." },
        { status: response.status === 429 ? 429 : 502 }
      );
    }

    const data = await response.json();

    const foods = (data.foods || []).map((food) => ({
      fdcId: food.fdcId,
      description: food.description,
      dataType: food.dataType,
      brandName: food.brandName || null,
      foodCategory: food.foodCategory || null,
      nutrients: (food.foodNutrients || []).map((n) => ({
        name: n.nutrientName,
        amount: n.value,
        unit: n.unitName,
      })),
    }));

    return Response.json({
      totalHits: data.totalHits || 0,
      foods,
    });

  } catch (error) {
    console.error("Nutrition search error:", error);

    return Response.json(
      { error: "Đã xảy ra lỗi khi tìm kiếm." },
      { status: 500 }
    );
  }
}
