"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "../training.module.css";

const MINUTES = [10, 15, 20, 30, 45, 60];
const SESSIONS = [2, 3, 4, 5, 6, 7];
const SECTIONS = [
  ["description", "📝 Mô tả ngắn"],
  ["instructions", "👟 Hướng dẫn thực hiện"],
  ["parent_guidance", "👨‍👧 Dành cho phụ huynh"],
];

function Choice({ legend, name, options, unit, value, onChange }) {
  return (
    <fieldset className={styles.field}>
      <legend>{legend}</legend>
      <div className={styles.chips}>
        {options.map((n) => (
          <label key={n}>
            <input type="radio" name={name} checked={value === n} onChange={() => onChange(n)} />
            <span>{n} {unit}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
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
          // eslint-disable-next-line @next/next/no-img-element -- GIF từ URL trong database
          <img key={item.url} src={item.url} alt={`Minh họa: ${name}`} onError={() => setFailed(true)} />
        )}
      </div>
      {items.length > 1 && (
        <div className={styles.picker}>
          {items.map((m, i) => (
            <button key={i} type="button" aria-pressed={i === pick}
              onClick={() => { setPick(i); setFailed(false); }}>Hình {i + 1}</button>
          ))}
        </div>
      )}
    </>
  );
}

export default function Trainer({ skillName, exercises }) {
  const [minutes, setMinutes] = useState(15);
  const [sessions, setSessions] = useState(3);
  const [index, setIndex] = useState(null); // null = đang thiết lập lịch
  const [done, setDone] = useState(false);
  const total = exercises.length;

  if (index === null) {
    return (
      <div className={styles.setup}>
        <h1>{skillName}</h1>
        <Choice legend="⏱️ Mỗi ngày tập bao lâu?" name="minutes" unit="phút" options={MINUTES} value={minutes} onChange={setMinutes} />
        <Choice legend="📅 Mỗi tuần tập mấy buổi?" name="sessions" unit="buổi" options={SESSIONS} value={sessions} onChange={setSessions} />
        {total === 0 && <p>Kỹ năng này chưa có bài tập được xuất bản.</p>}
        <button type="button" className={styles.primary} disabled={!total} onClick={() => setIndex(0)}>
          Bắt đầu tập luyện
        </button>
        <Link href="/thethao/bongda/co-ban">Chọn kỹ năng khác</Link>
      </div>
    );
  }

  const exercise = exercises[index];
  const last = index === total - 1;

  return (
    <div className={styles.wrap}>
      <nav className={styles.progress} aria-label="Chuyển bài tập">
        <button type="button" aria-label="Bài trước" disabled={index === 0 && !done}
          onClick={() => (done ? setDone(false) : setIndex(index - 1))}>←</button>
        <div className={styles.bar} role="progressbar" aria-label="Tiến độ" aria-valuemin={0}
          aria-valuemax={total} aria-valuenow={index + 1}>
          {exercises.map((e, i) => <span key={e.id} className={i <= index ? styles.filled : ""} />)}
        </div>
        <button type="button" aria-label={last ? "Hoàn thành" : "Bài tiếp theo"} disabled={done}
          onClick={() => (last ? setDone(true) : setIndex(index + 1))}>{last ? "✓" : "→"}</button>
      </nav>
      <p className={styles.meta}>
        {skillName}: bài {index + 1}/{total}. Lịch của bạn: {minutes} phút mỗi ngày, {sessions} buổi mỗi tuần.
      </p>

      {done ? (
        <div className={styles.setup} role="status">
          <h1>🎉 Con đã hoàn thành!</h1>
          <p>Con đã đi hết {total} bài tập của kỹ năng này.</p>
          <button type="button" className={styles.primary} onClick={() => { setDone(false); setIndex(0); }}>Tập lại từ đầu</button>
          <Link href="/thethao/bongda/co-ban">Chọn kỹ năng khác</Link>
        </div>
      ) : (
        <article key={exercise.id} className={styles.exercise}>
          <Media items={exercise.media} name={exercise.name} />
          <h1>{exercise.name}</h1>
          {SECTIONS.map(([field, title]) => exercise[field] && (
            <section key={field} className={styles.card}>
              <h2>{title}</h2>
              <p>{exercise[field]}</p>
            </section>
          ))}
        </article>
      )}
    </div>
  );
}
