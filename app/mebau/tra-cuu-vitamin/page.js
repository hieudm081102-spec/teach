import LookupPlaceholder from "../LookupPlaceholder";

export const metadata = {
  title: "Tra cứu vitamin & dưỡng chất | Mẹ Bầu | Daycon",
  description: "Tìm hiểu vai trò của các vitamin và dưỡng chất trong thai kỳ.",
};

export default function VitaminLookupPage() {
  return (
    <LookupPlaceholder
      kicker="DAYCON · MẸ BẦU"
      title="Tra cứu vitamin & dưỡng chất"
      description="Tìm hiểu vai trò của các vitamin và dưỡng chất trong thai kỳ."
      note="Daycon đang chuẩn bị dữ liệu từ nguồn đáng tin cậy. Mẹ luôn hỏi bác sĩ trước khi bổ sung vitamin hoặc dưỡng chất."
    />
  );
}
