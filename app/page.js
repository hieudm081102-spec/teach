import Link from "next/link";

export default function Home() {
  return (
    <main className="content home">
      <section className="home-hero">
        <h1>Cùng bố mẹ học và chơi mỗi ngày</h1>
        <p>Chọn một kỹ năng và tập theo từng cấp độ.</p>
        <Link className="home-cta" href="/thethao/bongda/co-ban">Bắt đầu luyện tập</Link>
      </section>
      <nav className="home-links" aria-label="Khám phá">
        <Link href="/thethao">Thể thao</Link>
        <Link href="/thethao/bongda">Đá bóng</Link>
        <Link href="/mebau">Mẹ Bầu</Link>
      </nav>
    </main>
  );
}
