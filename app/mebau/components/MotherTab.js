"use client";

import { useState } from "react";
import styles from "../pregnancy.module.css";
import {
  DEFAULT_MOTHER_IMAGE,
  categoryLabel,
  getFoodsForWeek,
  getMotherImage,
  getMotherMessage,
} from "@/lib/pregnancy-content";
import {
  diffDays,
  formatDate,
  formatWeight,
  localDateString,
} from "@/lib/pregnancy-utils";
import { FoodDetail, FoodStrip } from "./FoodSections";
import LookupCards from "./LookupCards";
import DiarySection from "./DiarySection";

function upcomingHint(date) {
  const days = diffDays(localDateString(), date);
  if (days === null) return "";
  if (days === 0) return "Hôm nay";
  if (days === 1) return "Ngày mai";
  return `Còn ${days} ngày`;
}

// Ghi nhận cân nặng mới + lịch sử (chức năng cân nặng đã có, nay nằm ở phần Mẹ).
function WeightCard({ history, saving, onAddWeight }) {
  const [weight, setWeight] = useState("");
  const [date, setDate] = useState(localDateString());
  const [note, setNote] = useState("");

  async function submit(event) {
    event.preventDefault();
    const ok = await onAddWeight({ action: "add-weight", weight, recordedDate: date, note });
    if (ok) {
      setWeight("");
      setNote("");
    }
  }

  return (
    <form className={styles.formCard} onSubmit={submit}>
      <div className={styles.sectionHeading}>
        <div>
          <span className={styles.cardKicker}>NHẬT KÝ CÂN NẶNG</span>
          <h2>Ghi nhận cân nặng mới</h2>
        </div>
      </div>
      <div className={styles.inlineFields}>
        <label className={styles.fieldLabel}>
          Cân nặng (kg)
          <input type="number" inputMode="decimal" min="1" max="500" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} required />
        </label>
        <label className={styles.fieldLabel}>
          Ngày ghi nhận
          <input type="date" value={date} max={localDateString()} onChange={(e) => setDate(e.target.value)} required />
        </label>
      </div>
      <label className={styles.fieldLabel}>
        Ghi chú
        <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Không bắt buộc" />
      </label>
      <button className={styles.secondaryButton} type="submit" disabled={saving}>{saving ? "Đang lưu..." : "Thêm vào lịch sử"}</button>
      <div className={styles.weightList}>
        {history.length ? [...history].reverse().map((item) => (
          <div className={styles.weightRow} key={item.id}>
            <span>{formatDate(item.recorded_date)}</span>
            <strong>{formatWeight(item.weight)} kg</strong>
            {item.note && <small>{item.note}</small>}
          </div>
        )) : <p className={styles.muted}>Chưa có lịch sử cân nặng.</p>}
      </div>
    </form>
  );
}

export default function MotherTab({
  profile,
  age,
  dueDate,
  latestWeight,
  weightHistory,
  upcoming,
  foods,
  foodsReady,
  diary,
  diaryReady,
  motherChanges,
  saving,
  runAction,
  postAction,
  onOpenProfile,
  onOpenFoodLookup,
  onOpenVitaminLookup,
}) {
  const hasWeek = Boolean(age);
  const weekFoods = hasWeek ? getFoodsForWeek(foods, age.currentWeek) : [];
  const weightText = latestWeight?.weight != null ? `${formatWeight(latestWeight.weight)} kg` : "Chưa cập nhật";

  return (
    <>
      <div className={styles.heroCard}>
        <div className={styles.heroCopy}>
          <span className={styles.cardKicker}>HÀNH TRÌNH CỦA MẸ</span>

          {age ? (
            <>
              <h2>Mẹ đang ở tuần thai thứ <strong>{age.currentWeek}</strong></h2>
              <p>{getMotherMessage(age.weeks)}</p>
            </>
          ) : (
            <>
              <h2>{profile ? "Chưa tính được tuổi thai" : "Chào mừng mẹ đến với Daycon"}</h2>
              <p>
                {profile
                  ? "Ngày đầu kỳ kinh cuối trong hồ sơ chưa hợp lệ. Mẹ hãy kiểm tra và cập nhật lại nhé."
                  : "Hãy nhập thông tin thai kỳ để Daycon đồng hành cùng mẹ mỗi tuần nhé!"}
              </p>
              <button type="button" className={styles.primaryButton} onClick={onOpenProfile}>
                {profile ? "Mở hồ sơ thai kỳ" : "Nhập thông tin thai kỳ"}
              </button>
            </>
          )}

          <div className={styles.heroTags}>
            <div className={styles.heroTag}>
              <span>Cân nặng hiện tại</span>
              <strong>{profile ? weightText : "—"}</strong>
              {latestWeight && <small>{formatDate(latestWeight.recorded_date, "short")}</small>}
            </div>
            <div className={styles.heroTag}>
              <span>Ngày dự sinh</span>
              <strong>{dueDate ? formatDate(dueDate) : "—"}</strong>
            </div>
            <div className={styles.heroTag}>
              <span>Lịch sắp tới</span>
              {upcoming ? (
                <>
                  <strong>{upcoming.title} · {formatDate(upcoming.date, "short")}</strong>
                  <small>{upcoming.kind === "event" ? categoryLabel(upcoming.category) : "Mốc thai kỳ"} · {upcomingHint(upcoming.date)}</small>
                </>
              ) : (
                <strong>Chưa có lịch sắp tới</strong>
              )}
            </div>
          </div>
        </div>

        <div className={styles.heroArt}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={styles.motherImage}
            src={getMotherImage(age ? age.weeks : 0)}
            alt="Hình minh họa mẹ bầu"
            onError={(event) => {
              if (!event.currentTarget.src.endsWith(DEFAULT_MOTHER_IMAGE)) {
                event.currentTarget.src = DEFAULT_MOTHER_IMAGE;
              }
            }}
          />
        </div>
      </div>

      <FoodStrip foods={weekFoods} week={age?.currentWeek} hasWeek={hasWeek} ready={foodsReady} />

      <LookupCards onOpenFood={onOpenFoodLookup} onOpenVitamins={onOpenVitaminLookup} />

      <FoodDetail foods={weekFoods} week={age?.currentWeek} hasWeek={hasWeek} ready={foodsReady} />

      {profile && motherChanges && (
        <div className={styles.developmentCard}>
          <span className={styles.cardKicker}>THAY ĐỔI CỦA MẸ · TUẦN {age ? age.currentWeek : ""}</span>
          <p>{motherChanges}</p>
        </div>
      )}

      {profile && (
        <WeightCard history={weightHistory} saving={saving} onAddWeight={runAction} />
      )}

      <DiarySection
        hasProfile={Boolean(profile)}
        ready={diaryReady}
        entries={diary}
        postAction={postAction}
        onOpenProfile={onOpenProfile}
      />
    </>
  );
}
