import TopicCard from "@/components/TopicCard";

export const metadata = { title: "Thể Thao | Daycon" };

// Thêm ảnh: điền đường dẫn vào image
const CARDS = [
  { id: "bongda", title: "Đá bóng", image: "/images/footballimg.png", href: "/thethao/bongda" },
  { id: "o2", image: "" },
  { id: "o3", image: "" },
  { id: "o4", image: "" },
];

export default function TheThao() {
  return (
    <main className="content content-topic">
      <div className="topic-grid">
        {CARDS.map(({ id, ...card }) => (
          <TopicCard key={id} {...card} />
        ))}
      </div>
    </main>
  );
}
