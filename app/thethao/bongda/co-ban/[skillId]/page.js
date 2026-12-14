import Link from "next/link";
import { notFound } from "next/navigation";
import { getLevels, getSkills } from "@/lib/training";
import styles from "../training.module.css";

export const dynamic = "force-dynamic";

export default async function SkillPage({ params }) {
  const { skillId } = await params;
  let skill;
  let levels;
  try {
    [skill] = await getSkills(skillId);
    if (skill) levels = await getLevels(skillId);
  } catch (error) {
    console.error("Không thể tải level:", error);
    return <main className="content"><p className={styles.notice}>Chưa tải được các level. Hãy kiểm tra bảng skill_levels và kết nối database.</p></main>;
  }
  if (!skill) notFound();

  return (
    <main className="content">
      <div className={styles.wrap}>
        <Link className={styles.back} href="/thethao/bongda/co-ban">← Tất cả kỹ năng</Link>
        <header className={`${styles.heading} ${styles.headingCentered}`}>
          <span className={styles.eyebrow}>KỸ NĂNG BÓNG ĐÁ</span>
          <h1>{skill.name}</h1>
          <p>Chọn cấp độ phù hợp để bắt đầu luyện tập.</p>
        </header>
        {levels.length === 0 ? (
          <p className={styles.notice}>Kỹ năng này chưa có level đang hoạt động trong database.</p>
        ) : (
          <div className={styles.levels}>
            {levels.map((level, index) => (
              <Link key={level.id} href={`/thethao/bongda/co-ban/${skill.id}/${level.id}`} className={styles.level}>
                <span className={styles.levelNumber}>LV {index + 1}</span>
                <span className={styles.levelName}>{level.name}</span>
                <span className={styles.levelArrow}>→</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
