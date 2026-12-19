"use client";

import { useEffect, useRef, useState } from "react";
import styles from "../pregnancy.module.css";
import {
  addDays,
  dateOnly,
  diffDays,
  formatDate,
  formatWeight,
  getDueDate,
  getPregnancyAge,
  localDateString,
} from "@/lib/pregnancy-utils";

// Modal xem / tạo / sửa hồ sơ thai kỳ.
// Component này chỉ được hiển thị sau khi dữ liệu mới nhất đã được tải từ database,
// nên các ô nhập luôn được điền bằng dữ liệu hiện tại.
export default function ProfileModal({ profile, latestWeight, onClose, onSave }) {
  const today = localDateString();
  const initialWeight = formatWeight(latestWeight?.weight);

  const [title, setTitle] = useState(profile?.title || "");
  const [lmp, setLmp] = useState(dateOnly(profile?.last_period_date));
  const [weight, setWeight] = useState(initialWeight);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const firstFieldRef = useRef(null);

  // Focus ô đầu tiên, khóa cuộn nền, đóng bằng phím Esc.
  useEffect(() => {
    firstFieldRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event) {
      if (event.key === "Escape" && !saving) onClose();
    }
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, saving]);

  const previewAge = getPregnancyAge(lmp, today);
  const previewDue = getDueDate(lmp);

  function validate() {
    if (!dateOnly(lmp)) return "Vui lòng chọn ngày đầu kỳ kinh cuối hợp lệ.";
    if (lmp > today) return "Ngày đầu kỳ kinh cuối không thể ở tương lai.";
    if (diffDays(lmp, today) > 308) return "Ngày đầu kỳ kinh cuối quá xa (hơn 44 tuần). Vui lòng kiểm tra lại.";
    if (title.trim().length > 100) return "Tên hồ sơ tối đa 100 ký tự.";
    if (weight !== "") {
      const n = Number(weight);
      if (!Number.isFinite(n) || n <= 0 || n > 500) return "Cân nặng phải là số lớn hơn 0.";
    }
    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    // Chỉ gửi cân nặng khi mẹ thực sự thay đổi, tránh tạo thêm bản ghi trùng.
    const weightChanged = weight !== "" && Number(weight) !== Number(initialWeight || NaN);

    setSaving(true);
    setError("");
    const result = await onSave({
      title: title.trim(),
      lastPeriodDate: lmp,
      currentWeight: weightChanged ? weight : "",
      weightDate: today,
      weightNote: latestWeight?.recorded_date === today ? latestWeight.note || "" : "",
    });

    if (!result.ok) {
      setError(result.message);
      setSaving(false);
    }
  }

  return (
    <div
      className={styles.modalBackdrop}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <form
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className={styles.modalHead}>
          <div>
            <span className={styles.cardKicker}>HỒ SƠ THAI KỲ</span>
            <h2 id="profile-modal-title">{profile ? "Thông tin thai kỳ của mẹ" : "Tạo hồ sơ thai kỳ"}</h2>
          </div>
          <button type="button" className={styles.modalClose} onClick={onClose} disabled={saving} aria-label="Đóng">×</button>
        </div>

        <label className={styles.fieldLabel}>
          Tên hồ sơ
          <input
            ref={firstFieldRef}
            type="text"
            value={title}
            maxLength={100}
            placeholder="Ví dụ: Thai kỳ của tôi"
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>

        <label className={styles.fieldLabel}>
          Ngày đầu tiên của kỳ kinh cuối (LMP)
          <input
            type="date"
            value={lmp}
            max={today}
            min={addDays(today, -308) || undefined}
            onChange={(event) => setLmp(event.target.value)}
            required
          />
        </label>

        <label className={styles.fieldLabel}>
          Cân nặng hiện tại của mẹ (kg)
          <input
            type="number"
            inputMode="decimal"
            min="1"
            max="500"
            step="0.1"
            value={weight}
            placeholder="Ví dụ: 55.5"
            onChange={(event) => setWeight(event.target.value)}
          />
        </label>

        <div className={styles.previewRow}>
          <div>
            <span>Tuổi thai hiện tại</span>
            <strong>{previewAge && !previewAge.isFuture ? `${previewAge.weeks} tuần ${previewAge.days} ngày` : "—"}</strong>
          </div>
          <div>
            <span>Ngày dự sinh (LMP + 280 ngày)</span>
            <strong>{previewDue ? formatDate(previewDue) : "—"}</strong>
          </div>
        </div>

        {error && <div className={styles.error} role="alert">{error}</div>}

        <div className={styles.modalActions}>
          <button type="button" className={styles.secondaryButton} onClick={onClose} disabled={saving}>Hủy</button>
          <button type="submit" className={styles.primaryButton} disabled={saving}>
            {saving ? "Đang lưu..." : profile ? "Lưu thay đổi" : "Tạo hồ sơ"}
          </button>
        </div>
      </form>
    </div>
  );
}
