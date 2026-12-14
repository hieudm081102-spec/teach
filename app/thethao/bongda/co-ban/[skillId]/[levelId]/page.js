import Link from "next/link";
import { notFound } from "next/navigation";
import { getExercises, getLevels, getSkills } from "@/lib/training";
import Trainer from "../Trainer";
import styles from "../../training.module.css";

export const dynamic = "force-dynamic";

export default async function LevelPage({ params }) {
  const { skillId, levelId } = await params;
  let skill;
  let level;
  let exercises;
  try {
    [skill] = await getSkills(skillId);
    if (skill) {
      const levels = await getLevels(skillId);
      level = levels.find((item) => item.id === levelId);
      if (level) exercises = await getExercises(levelId);
    }
  } catch (error) {
    console.error("Không thể tải bài tập:", error);
    return <main className="content"><p className={styles.notice}>Chưa tải được bài tập. Vui lòng kiểm tra database.</p></main>;
  }
  if (!skill || !level) notFound();

  return (
    <main className="content">
      <div className={styles.wrap}>
        <div className={styles.breadcrumbs}>
          <Link href="/thethao/bongda/co-ban">Kỹ năng</Link><span>›</span>
          <Link href={`/thethao/bongda/co-ban/${skill.id}`}>{skill.name}</Link><span>›</span>
          <span>{level.name}</span>
        </div>
        <Trainer key={level.id} skillId={skill.id} skillName={skill.name} levelName={level.name} exercises={exercises ?? []} />
      </div>
    </main>
  );
}
