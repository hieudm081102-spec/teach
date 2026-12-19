"use client";

import { useState } from "react";
import styles from "../pregnancy.module.css";
import { formatDateTime } from "@/lib/pregnancy-utils";

const MAX_LENGTH = 5000;

// Nhật ký của mẹ: thêm, sửa, xóa. Dữ liệu lưu trong Neon (bảng pregnancy_diary_entries).
export default function DiarySection({ hasProfile, ready, entries, postAction, onOpenProfile }) {
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [confirmId, setConfirmId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  async function addEntry(event) {
    event.preventDefault();
    if (adding) return;
    if (!draft.trim()) {
      setMessage({ type: "error", text: "Mẹ hãy viết vài dòng trước khi lưu nhé." });
      return;
    }
    setAdding(true);
    setMessage({ type: "", text: "" });
    const result = await postAction({ action: "add-diary", content: draft });
    setAdding(false);
    if (result.ok) {
      setDraft("");
      setMessage({ type: "success", text: "Đã lưu nhật ký." });
    } else {
      setMessage({ type: "error", text: result.message });
    }
  }

  async function saveEdit(entryId) {
    if (!editText.trim()) {
      setMessage({ type: "error", text: "Nội dung nhật ký không được để trống." });
      return;
    }
    setBusyId(entryId);
    setMessage({ type: "", text: "" });
    const result = await postAction({ action: "update-diary", entryId, content: editText });
    setBusyId(null);
    if (result.ok) {
      setEditingId(null);
      setMessage({ type: "success", text: "Đã cập nhật nhật ký." });
    } else {
      setMessage({ type: "error", text: result.message });
    }
  }

  async function removeEntry(entryId) {
    setBusyId(entryId);
    setMessage({ type: "", text: "" });
    const result = await postAction({ action: "delete-diary", entryId });
    setBusyId(null);
    setConfirmId(null);
    setMessage(
      result.ok
        ? { type: "success", text: "Đã xóa nhật ký." }
        : { type: "error", text: result.message }
    );
  }

  return (
    <section className={styles.diaryCard} aria-labelledby="diary-title">
      <div className={styles.sectionHeading}>
        <div>
          <span className={styles.cardKicker}>GÓC NHỎ CỦA MẸ</span>
          <h2 id="diary-title">Nhật ký của mẹ</h2>
          <p>Lưu giữ những cảm xúc và khoảnh khắc đáng nhớ trong hành trình mang thai.</p>
        </div>
      </div>

      {!hasProfile ? (
        <div className={styles.diaryEmpty}>
          <p>Mẹ hãy tạo hồ sơ thai kỳ để bắt đầu viết nhật ký nhé.</p>
          <button type="button" className={styles.primaryButton} onClick={onOpenProfile}>Nhập thông tin thai kỳ</button>
        </div>
      ) : (
        <>
          <form className={styles.diaryForm} onSubmit={addEntry}>
            <textarea
              value={draft}
              maxLength={MAX_LENGTH}
              rows={4}
              placeholder="Hôm nay mẹ cảm thấy thế nào?"
              aria-label="Nội dung nhật ký"
              onChange={(event) => setDraft(event.target.value)}
            />
            <div className={styles.diaryFormFoot}>
              <small className={styles.muted}>{draft.length}/{MAX_LENGTH}</small>
              <button type="submit" className={styles.primaryButton} disabled={adding}>
                {adding ? "Đang lưu..." : "Lưu nhật ký"}
              </button>
            </div>
          </form>

          {message.text && (
            <div className={message.type === "error" ? styles.error : styles.successNote} role={message.type === "error" ? "alert" : "status"}>
              {message.text}
            </div>
          )}

          {!ready ? (
            <div className={styles.emptyCard}>Nhật ký chưa được cài đặt trong cơ sở dữ liệu (cần chạy file migration).</div>
          ) : !entries.length ? (
            <div className={styles.emptyCard}>Chưa có nhật ký nào. Mẹ hãy viết dòng đầu tiên nhé.</div>
          ) : (
            <div className={styles.diaryList}>
              {entries.map((entry) => {
                const edited = new Date(entry.updated_at) - new Date(entry.created_at) > 1500;
                const busy = busyId === entry.id;
                return (
                  <article className={styles.diaryEntry} key={entry.id}>
                    <div className={styles.diaryMeta}>
                      <time dateTime={entry.created_at}>{formatDateTime(entry.created_at)}</time>
                      {edited && <small>đã chỉnh sửa</small>}
                    </div>

                    {editingId === entry.id ? (
                      <>
                        <textarea
                          value={editText}
                          maxLength={MAX_LENGTH}
                          rows={4}
                          aria-label="Sửa nhật ký"
                          onChange={(event) => setEditText(event.target.value)}
                        />
                        <div className={styles.diaryActions}>
                          <button type="button" className={styles.primaryButton} disabled={busy} onClick={() => saveEdit(entry.id)}>
                            {busy ? "Đang lưu..." : "Lưu"}
                          </button>
                          <button type="button" className={styles.secondaryButton} disabled={busy} onClick={() => setEditingId(null)}>Hủy</button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className={styles.diaryText}>{entry.content}</p>
                        <div className={styles.diaryActions}>
                          {confirmId === entry.id ? (
                            <>
                              <span className={styles.muted}>Xóa nhật ký này?</span>
                              <button type="button" className={styles.dangerButton} disabled={busy} onClick={() => removeEntry(entry.id)}>
                                {busy ? "Đang xóa..." : "Xóa"}
                              </button>
                              <button type="button" className={styles.textButton} disabled={busy} onClick={() => setConfirmId(null)}>Giữ lại</button>
                            </>
                          ) : (
                            <>
                              <button type="button" className={styles.textButton} onClick={() => { setEditingId(entry.id); setEditText(entry.content); setConfirmId(null); }}>Sửa</button>
                              <button type="button" className={styles.textButton} onClick={() => { setConfirmId(entry.id); setEditingId(null); }}>Xóa</button>
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
