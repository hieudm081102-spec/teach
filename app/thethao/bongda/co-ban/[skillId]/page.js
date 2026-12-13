import { notFound } from "next/navigation";
import { getExercises, getSkills } from "@/lib/training";
import Trainer from "./Trainer";
import styles from "../training.module.css";

export const dynamic = "force-dynamic";

export default async function SkillPage({ params }) {
  const { skillId } = await params;
  let skill, exercises;
  try {
    [skill] = await getSkills(skillId);
    if (skill) exercises = await getExercises(skillId);
  } catch (error) {
    console.error(error);
    return <main className="content"><p className={styles.notice}>Chưa tải được bài tập. Vui lòng thử lại sau.</p></main>;
  }
  if (!skill) notFound();

  return (
    <main className="content">
      <Trainer key={skill.id} skillName={skill.name} exercises={exercises} />
    </main>
  );
}
