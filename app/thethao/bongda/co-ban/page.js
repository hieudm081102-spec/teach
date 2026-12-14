import Link from "next/link";
import { getSkills } from "@/lib/training";
import styles from "./training.module.css";

export const metadata = { title: "Kỹ thuật cơ bản | Daycon" };
export const dynamic = "force-dynamic";

export default async function CoBan() {
  let skills;
  try {
    skills = await getSkills();
  } catch (error) {
    console.error(error);
    return <main className="content"><p className={styles.notice}>Chưa tải được danh sách kỹ năng. Vui lòng thử lại sau.</p></main>;
  }

  return (
    <main className="content">
      <div className={styles.wrap}>
        <h1 className={styles.mainTitle}>Chọn một kỹ năng</h1>
        {skills.length === 0 && <p className={styles.notice}>Chưa có kỹ năng nào.</p>}
        {[...new Set(skills.map((s) => s.category))].map((category) => (
          <section key={category}>
            <h2>{category}</h2>
            <div className={styles.skills}>
              {skills.filter((s) => s.category === category).map((s) => (
                <Link key={s.id} className={styles.skill} href={`/thethao/bongda/co-ban/${s.id}`}>
                  ⚽ {s.name}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
