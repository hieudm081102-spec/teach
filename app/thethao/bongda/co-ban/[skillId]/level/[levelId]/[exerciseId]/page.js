import Link from "next/link";
import { notFound } from "next/navigation";
import { getExercises, getSkillAndLevels } from "@/lib/training";
import Media from "../../../../_components/Media";
import { BASE, Crumbs, LoadError } from "../../../../_components/ui";
import styles from "../../../../training.module.css";

export const dynamic = "force-dynamic";

// Mỗi dòng trong cột instructions (hoặc mỗi phần tử nếu là mảng JSON) là một bước
function toSteps(text) {
  let lines = text.split(/\r?\n|\\n/);
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed) && parsed.every((x) => typeof x === "string")) lines = parsed;
  } catch {}
  return lines
    .map((l) => l.trim().replace(/^(bước\s*\d+\s*[:.)-]|\d+[.)](?=\s)|[-•*](?=\s))\s*/i, ""))
    .filter(Boolean);
}

export default async function ExercisePage({ params }) {
  const { skillId, levelId, exerciseId } = await params;
  let data, exercises;
  try {
    data = await getSkillAndLevels(skillId, levelId);
    if (data.level) exercises = await getExercises(levelId);
  } catch (error) {
    console.error(error);
    return <LoadError what="bài tập" />;
  }
  const { skill, level } = data;
  const index = exercises?.findIndex((e) => e.id === exerciseId) ?? -1;
  if (index < 0) notFound();

  const exercise = exercises[index];
  const previous = exercises[index - 1];
  const next = exercises[index + 1];
  const levelHref = `${BASE}/${skill.id}/level/${level.id}`;
  const steps = exercise.instructions ? toSteps(exercise.instructions) : [];

  return (
    <main className="content">
      <article className={styles.wrap}>
        <Crumbs items={[[skill.name, `${BASE}/${skill.id}`], [`LV${level.number}`, levelHref]]} />
        <div className={styles.progress}>
          <span>Bài {index + 1}/{exercises.length}</span>
          <progress max={exercises.length} value={index + 1} aria-label="Tiến độ trong Level" />
        </div>
        <h1 className={styles.title}>{exercise.name}</h1>
        <Media key={exercise.id} items={exercise.media} name={exercise.name} />
        {exercise.description && (
          <section className={styles.card}>
            <h2>📝 Mô tả</h2>
            <p>{exercise.description}</p>
          </section>
        )}
        {steps.length > 0 && (
          <section className={styles.card}>
            <h2>👟 Hướng dẫn từng bước</h2>
            <ol className={styles.steps}>
              {steps.map((step, i) => <li key={i}>{step}</li>)}
            </ol>
          </section>
        )}
        {exercise.parent_guidance && (
          <section className={`${styles.card} ${styles.parent}`}>
            <h2>👨‍👧 Dành cho phụ huynh</h2>
            <p>{exercise.parent_guidance}</p>
          </section>
        )}
        <nav className={styles.pager} aria-label="Chuyển bài tập">
          {previous ? (
            <Link className={styles.secondary} href={`${levelHref}/${previous.id}`}>← Bài trước</Link>
          ) : (
            <Link className={styles.secondary} href={levelHref}>← Danh sách bài</Link>
          )}
          {next ? (
            <Link className={styles.primary} href={`${levelHref}/${next.id}`}>Bài tiếp theo →</Link>
          ) : (
            <Link className={styles.primary} href={`${levelHref}?xong=1`}>Hoàn thành 🎉</Link>
          )}
        </nav>
      </article>
    </main>
  );
}
