"use client";

import { useState } from "react";
import styles from "../training.module.css";

export default function Media({ items, name }) {
  const [pick, setPick] = useState(0);
  const [failed, setFailed] = useState(false);
  const item = items[pick];
  const fail = () => setFailed(true);
  return (
    <>
      <div className={styles.media}>
        {!item || failed ? (
          <p>🖼️ {item ? "Không tải được hình minh họa." : "Bài tập này chưa có hình minh họa."}</p>
        ) : item.video ? (
          <video key={item.url} src={item.url} controls autoPlay loop muted playsInline onError={fail} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- GIF từ URL trong database
          <img key={item.url} src={item.url} alt={`Minh họa: ${name}`} onError={fail}
            // ảnh có thể lỗi trước khi React kịp gắn onError
            ref={(img) => { if (img?.complete && !img.naturalWidth) fail(); }} />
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
