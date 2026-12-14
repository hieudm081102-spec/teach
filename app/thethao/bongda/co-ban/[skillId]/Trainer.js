"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "../training.module.css";

const SECTIONS = [
  ["description", "📝 Mô tả bài tập"],
  ["instructions", "👟 Cách thực hiện"],
  ["parent_guidance", "👨‍👧 Hướng dẫn dành cho phụ huynh"],
];

// Một số nội dung trong database lưu xuống dòng dưới dạng ký tự \\n.
// Chuyển chúng thành xuống dòng thật trước khi hiển thị.
function formatExerciseText(value) {
  if (typeof value !== "string") return value ?? "";
  return value
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\n");
}

function Media({ items, name }) {
  const [pick, setPick] = useState(0);
  const [failed, setFailed] = useState(false);
  const item = items[pick];
  return (
    <>
      <div className={styles.media}>
        {!item || failed ? (
          <p>🖼️ {item ? "Không tải được hình minh họa." : "Bài tập này chưa có hình minh họa."}</p>
        ) : item.video ? (
          <video key={item.url} src={item.url} controls autoPlay loop muted playsInline onError={() => setFailed(true)} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- GIF/ảnh được quản lý trong database
          <img key={item.url} src={item.url} alt={`Minh họa: ${name}`} onError={() => setFailed(true)} />
        )}
      </div>
      {items.length > 1 && (
        <div className={styles.picker}>
          {items.map((media, index) => (
            <button key={`${media.url}-${index}`} type="button" aria-pressed={index === pick}
              onClick={() => { setPick(index); setFailed(false); }}>Minh họa {index + 1}</button>
          ))}
        </div>
      )}
    </>
  );
}

export default function Trainer({ skillId, skillName, levelName, exercises }) {
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  const total = exercises.length;

  if (total === 0) {
    return (
      <section className={styles.emptyState}>
        <h1>{skillName} · {levelName}</h1>
        <p>Level này chưa có bài tập được xuất bản.</p>
        <Link href="/thethao/bongda/co-ban">Quay lại danh sách kỹ năng</Link>
      </section>
    );
  }

  const exercise = exercises[index];
  const last = index === total - 1;

  return (
    <div className={styles.wrap}>
      <header className={`${styles.heading} ${styles.headingCentered}`}>
        <span className={styles.eyebrow}>{skillName}</span>
        <h1>{levelName}</h1>
      </header>

      <nav className={styles.progress} aria-label="Tiến độ bài tập">
        <button type="button" aria-label="Bài trước" disabled={index === 0 || done}
          onClick={() => setIndex((current) => Math.max(0, current - 1))}>←</button>
        <div className={styles.progressTrack} role="progressbar" aria-label="Tiến độ" aria-valuemin={0}
          aria-valuemax={total} aria-valuenow={done ? total : index + 1}>
          <span style={{ width: `${(done ? total : index + 1) / total * 100}%` }} />
        </div>
        <span className={styles.counter}>{done ? total : index + 1}/{total}</span>
        <button type="button" aria-label="Bài tiếp theo" disabled={done || last}
          onClick={() => setIndex((current) => Math.min(total - 1, current + 1))}>→</button>
      </nav>

      {done ? (
        <section className={styles.complete} role="status">
          <div className={styles.completeIcon}>🎉</div>
          <h2>Hoàn thành level!</h2>
          <p>Con đã hoàn thành tất cả {total} bài tập trong {levelName}.</p>
          <button type="button" className={styles.primary} onClick={() => { setDone(false); setIndex(0); }}>Tập lại level này</button>
          <Link href={`/thethao/bongda/co-ban/${skillId}`}>Quay lại các level</Link>
          <Link href="/thethao/bongda/co-ban">Chọn kỹ năng khác</Link>
        </section>
      ) : (
        <article key={exercise.id} className={styles.exercise}>
          <div className={styles.exerciseTopline}>
            <span className={styles.exerciseTag}>BÀI TẬP {index + 1}</span>
            <span className={styles.levelTag}>{levelName}</span>
          </div>
          <h2 className={styles.exerciseTitle}>{exercise.name}</h2>
          <Media items={exercise.media} name={exercise.name} />
          {SECTIONS.map(([field, title]) => exercise[field] && (
            <section key={field} className={styles.card}>
              <h3>{title}</h3>
              <p>{formatExerciseText(exercise[field])}</p>
            </section>
          ))}
          {last && (
  <div className={`${styles.navigation} ${styles.navigationCentered}`}>
    <button type="button" className={styles.primary} onClick={() => setDone(true)}>
      Hoàn thành level ✓
    </button>
  </div>
)}
        </article>
      )}
    </div>
  );
}
