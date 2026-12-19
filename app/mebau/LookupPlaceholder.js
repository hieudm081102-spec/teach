import Link from "next/link";
import styles from "./pregnancy.module.css";

// Khung trang tra cứu dùng chung. Hiện chưa có nguồn dữ liệu nên hiển thị
// trạng thái "đang chuẩn bị" thay vì tự viết nội dung dinh dưỡng/vitamin.
// Khi có dữ liệu đáng tin cậy, thay phần <div className={styles.emptyCard}> bên dưới.
export default function LookupPlaceholder({ kicker, title, description, note }) {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href="/mebau" className={styles.backLink}>← Quay lại Mẹ Bầu</Link>
        <header className={styles.pageHeader}>
          <div>
            <span className={styles.eyebrow}>{kicker}</span>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
        </header>
        <div className={styles.emptyCard}>
          <strong>Mục này đang được chuẩn bị.</strong>
          <p className={styles.muted}>{note}</p>
        </div>
      </div>
    </main>
  );
}
