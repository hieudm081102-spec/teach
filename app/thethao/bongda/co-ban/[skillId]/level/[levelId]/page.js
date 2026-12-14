import Link from "next/link";
import { notFound } from "next/navigation";
import { getExercises, getSkillAndLevels } from "@/lib/training";
import { BASE, Crumbs, LoadError } from "../../../_components/ui";
import styles from "../../../training.module.css";

export const dynamic = "force-dynamic";

export default async function LevelPage({ params, searchParams }) {
  const { skillId, levelId } = await params;
  const finished = (await searchParams).xong === "1";
  let data, exercises;
  try {
    data = await getSkillAndLevels(skillId, levelId);
    if (data.level) exercises = await getExercises(levelId);
  } catch (error) {
    console.error(error);
    return <LoadError what="danh sách bài tập" />;
  }
  const { skill, level } = data;
  if (!level) notFound();
  const href = `${BASE}/${skill.id}/level/${level.id}`;

  return (
    <main className="content">
      <div className={styles.wrap}>
        <Crumbs items={[[skill.name, `${BASE}/${skill.id}`]]} />
        <h1 className={styles.title}>LV{level.number}{level.name && ` · ${level.name}`}</h1>
        {finished && exercises.length > 0 && (
          <p className={styles.cheer} role="status">🎉 Giỏi quá! Con đã đi hết các bài của Level này.</p>
        )}
        {exercises.length === 0 && <p className={styles.notice}>Level này chưa có bài tập được xuất bản.</p>}
        <ol className={styles.list}>
          {exercises.map((e, i) => (
            <li key={e.id}>
              <Link className={styles.tile} href={`${href}/${e.id}`}>
                <span className={styles.badge}>{i + 1}</span>
                <span className={styles.tileText}>
                  <strong>{e.name}</strong>
                  {e.description && <small className={styles.clamp}>{e.description}</small>}
                </span>
                <span aria-hidden="true">›</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
