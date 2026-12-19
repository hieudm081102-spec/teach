import LookupPlaceholder from "../LookupPlaceholder";

export const metadata = {
  title: "Tra cứu thực phẩm | Mẹ Bầu | Daycon",
  description: "Tìm hiểu những thực phẩm mẹ bầu có thể sử dụng.",
};

export default function FoodLookupPage() {
  return (
    <LookupPlaceholder
      kicker="DAYCON · MẸ BẦU"
      title="Tra cứu thực phẩm"
      description="Tìm hiểu những thực phẩm mẹ bầu có thể sử dụng."
      note="Daycon đang chuẩn bị dữ liệu từ nguồn đáng tin cậy. Trong lúc chờ, mẹ có thể xem gợi ý thực phẩm theo tuần ở tab Mẹ."
    />
  );
}
