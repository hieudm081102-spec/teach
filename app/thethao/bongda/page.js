import TopicCard from "@/components/TopicCard";

export const metadata = { title: "Đá bóng | Daycon" };

// Thêm ảnh: đặt file vào public/images rồi điền vào image, vd "/images/co-ban.jpg"
const CARDS = [
  { title: "Kỹ thuật cơ bản", image: "/images/kythuatcoban.png", href: "/thethao/bongda/co-ban" },
  { title: "Kỹ thuật nâng cao", image: "/images/kythuatnangcao.png" },
  { title: "Chiến thuật sân 5", image: "/images/chienthuat.png" },
];

export default function BongDa() {
  return (
    <main className="content content-topic">
      <div className="topic-grid">
        {CARDS.map((card) => (
          <TopicCard key={card.title} {...card} />
        ))}
      </div>
    </main>
  );
}
