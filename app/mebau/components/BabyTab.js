"use client";

import styles from "../pregnancy.module.css";
import {
  DEFAULT_BABY_IMAGE,
  getBabyImage,
  getBabyMessage,
  getFruitSize,
} from "@/lib/pregnancy-content";

// Trái tim pastel hiển thị khi chưa có thông tin thai kỳ.
function HeartArt() {
  return (
    <svg className={styles.heartArt} viewBox="0 0 200 180" role="img" aria-label="Trái tim pastel">
      <defs>
        <linearGradient id="heartGradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFD6DC" />
          <stop offset="1" stopColor="#EDBECA" />
        </linearGradient>
      </defs>
      <path
        d="M100 160C40 118 16 86 16 56c0-24 18-40 40-40 17 0 33 9 44 26 11-17 27-26 44-26 22 0 40 16 40 40 0 30-24 62-84 104Z"
        fill="url(#heartGradient)"
        stroke="#fff"
        strokeWidth="6"
      />
      <ellipse cx="60" cy="50" rx="16" ry="9" fill="#fff" opacity=".55" transform="rotate(-28 60 50)" />
    </svg>
  );
}

export default function BabyTab({ profile, age, daysRemaining, fetal, onOpenProfile }) {
  const fruit = age ? getFruitSize(age.weeks) : null;
  // Có hồ sơ nhưng không tính được tuổi thai (LMP thiếu/không hợp lệ/ở tương lai).
  const lmpProblem = Boolean(profile) && !age;

  return (
    <>
      <div className={styles.heroCard}>
        <div className={styles.heroCopy}>
          <span className={styles.cardKicker}>HÀNH TRÌNH CỦA BÉ</span>

          {age ? (
            <>
              <h2>Tuần thai thứ <strong>{age.currentWeek}</strong></h2>
              <p>{getBabyMessage(age.weeks)}</p>
              <div className={styles.heroTags}>
                <div className={styles.heroTag}>
                  <span>Tuổi thai</span>
                  <strong>{age.weeks} tuần {age.days} ngày</strong>
                </div>
                <div className={styles.heroTag}>
                  <span>Ngày đến dự sinh</span>
                  <strong>{daysRemaining} ngày</strong>
                </div>
              </div>
            </>
          ) : lmpProblem ? (
            <>
              <h2>Chưa tính được tuổi thai</h2>
              <p>Ngày đầu kỳ kinh cuối trong hồ sơ chưa hợp lệ. Mẹ hãy kiểm tra và cập nhật lại nhé.</p>
              <button type="button" className={styles.primaryButton} onClick={onOpenProfile}>Mở hồ sơ thai kỳ</button>
            </>
          ) : (
            <>
              <h2>Chào mừng mẹ đến với Daycon</h2>
              <p>Hãy nhập thông tin thai kỳ để bắt đầu theo dõi hành trình của bé nhé!</p>
              <button type="button" className={styles.primaryButton} onClick={onOpenProfile}>Nhập thông tin thai kỳ</button>
            </>
          )}
        </div>

        <div className={styles.heroArt}>
          {age ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className={styles.babyImage}
                src={getBabyImage(age.weeks)}
                alt={`Hình minh họa em bé ở tuần thai thứ ${age.currentWeek}`}
                onError={(event) => {
                  // Ảnh lỗi -> quay về ảnh mặc định, tránh vòng lặp lỗi.
                  if (!event.currentTarget.src.endsWith(DEFAULT_BABY_IMAGE)) {
                    event.currentTarget.src = DEFAULT_BABY_IMAGE;
                  }
                }}
              />
              {fruit && (
                <div className={styles.fruitBlock}>
                  <p className={styles.fruitLine}>
                    Bé hiện tại to bằng quả: <strong><span aria-hidden="true">{fruit.icon}</span> {fruit.name}</strong>
                  </p>
                  <small>Mốc tham khảo {fruit.milestone}: {fruit.size}. Đây là kích thước ước tính, có thể khác nhau giữa từng thai nhi.</small>
                </div>
              )}
            </>
          ) : (
            <HeartArt />
          )}
        </div>
      </div>

      {age && (
        <>
          <div className={styles.sectionHeading}>
            <div>
              <span className={styles.cardKicker}>MỖI TUẦN MỘT ĐIỀU MỚI</span>
              <h2>Bé phát triển thế nào?</h2>
            </div>
          </div>
          {fetal && (fetal.development || fetal.weekly_highlights || fetal.recommendations) ? (
            <div className={styles.developmentCard}>
              <div className={styles.developmentTop}><span>Tuần {fetal.week}</span></div>
              {fetal.development && <p>{fetal.development}</p>}
              {fetal.weekly_highlights && <p>{fetal.weekly_highlights}</p>}
              {fetal.recommendations && (
                <div className={styles.softNote}>
                  <strong>Gợi ý cho mẹ</strong>
                  <p>{fetal.recommendations}</p>
                </div>
              )}
              {fetal.source_note && <small className={styles.sourceNote}>{fetal.source_note}</small>}
            </div>
          ) : (
            <div className={styles.emptyCard}>Chưa có nội dung phát triển cho tuần thai này trong cơ sở dữ liệu.</div>
          )}
        </>
      )}
    </>
  );
}
