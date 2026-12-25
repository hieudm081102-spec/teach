import Link from "next/link";

export default function HocTapPage() {
  return (
    <main className="math-page">
      <section className="math-hero">
        <div className="math-hero-copy">
          <span className="math-eyebrow">DAYCON · KHÁM PHÁ TRI THỨC</span>
          <h1>HỌC TẬP</h1>
          <p>Mỗi ngày học một điều mới, cùng con tiến bộ từng chút một.</p>
        </div>
      </section>
      <section className="math-tools-grid math-subject-grid">
        <Link href="/hoctap/toan-hoc" className="math-tool-card math-tool-primary">
          <span className="math-tool-icon">➗</span><strong>Toán học</strong>
          <span>Luyện tập Toán học lớp 2</span><span className="math-tool-action">Khám phá →</span>
        </Link>
        <Link href="/hoctap/tieng-viet" className="math-tool-card math-tool-primary">
          <span className="math-tool-icon">📖</span><strong>Tiếng Việt</strong><span>Đọc truyện và rèn luyện kỹ năng đọc hiểu</span><span className="math-tool-action">Khám phá →</span>
        </Link>
        <Link href="/hoctap/tieng-anh" className="math-tool-card math-tool-disabled">
          <span className="math-tool-icon">🔤</span><strong>Tiếng Anh</strong><span>Khám phá thế giới ngôn ngữ</span><span className="math-coming-soon">COMING SOON</span>
        </Link>
      </section>
    </main>
  );
}
