import Link from "next/link";
import styles from "../training.module.css";

export const BASE = "/thethao/bongda/co-ban";

export function Crumbs({ items = [] }) {
  return (
    <nav className={styles.crumbs} aria-label="Đường dẫn">
      <Link href="/thethao">Thể thao</Link>
      <Link href="/thethao/bongda">Bóng đá</Link>
      <Link href={BASE}>Mới bắt đầu</Link>
      {items.map(([label, href]) => (
        <Link key={href} href={href}>{label}</Link>
      ))}
    </nav>
  );
}

export function LoadError({ what }) {
  return (
    <main className="content">
      <p className={styles.notice}>Chưa tải được {what}. Vui lòng thử lại sau.</p>
    </main>
  );
}
