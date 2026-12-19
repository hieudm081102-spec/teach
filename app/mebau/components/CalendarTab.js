"use client";

import { useMemo, useState } from "react";
import styles from "../pregnancy.module.css";
import { categoryLabel } from "@/lib/pregnancy-content";
import { dateOnly, formatDate, localDateString } from "@/lib/pregnancy-utils";

function getMonthCells(monthDate) {
  const first = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const mondayOffset = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - mondayOffset);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

// Tab Bảng Lịch: giữ nguyên chức năng cũ (lịch tháng, mốc thai kỳ, thêm/xóa/hoàn thành sự kiện).
export default function CalendarTab({ profile, events, markers, saving, runAction }) {
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(localDateString());
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventDate, setNewEventDate] = useState(localDateString());
  const [newEventCategory, setNewEventCategory] = useState("CHECKUP");
  const [newEventDescription, setNewEventDescription] = useState("");

  const calendarCells = useMemo(() => getMonthCells(month), [month]);
  const selectedEvents = events.filter((item) => dateOnly(item.event_date) === selectedDate);
  const selectedMilestones = markers.filter((item) => item.date === selectedDate);

  async function addEvent(event) {
    event.preventDefault();
    const ok = await runAction({
      action: "add-event",
      title: newEventTitle,
      eventDate: newEventDate,
      category: newEventCategory,
      description: newEventDescription,
    });
    if (ok) {
      setNewEventTitle("");
      setNewEventDescription("");
    }
  }

  return (
    <>
      <div className={styles.sectionHeading}><div><span className={styles.cardKicker}>CÁC MỐC QUAN TRỌNG</span><h2>Bảng lịch thai kỳ</h2><p>Theo dõi lịch khám, sự kiện và các mốc theo tuần thai.</p></div></div>
      {!profile ? (
        <div className={styles.emptyCard}>Mẹ hãy tạo hồ sơ thai kỳ trước để xem các mốc theo tuần.</div>
      ) : (
        <>
          <div className={styles.calendarCard}>
            <div className={styles.calendarHeader}>
              <button type="button" aria-label="Tháng trước" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
              <strong>{new Intl.DateTimeFormat("vi-VN", { month: "long", year: "numeric" }).format(month)}</strong>
              <button type="button" aria-label="Tháng sau" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
            </div>
            <div className={styles.calendarGrid}>
              {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((day) => <span className={styles.weekday} key={day}>{day}</span>)}
              {calendarCells.map((date) => {
                const key = localDateString(date);
                const hasEvent = events.some((item) => dateOnly(item.event_date) === key);
                const hasMilestone = markers.some((item) => item.date === key);
                const isToday = key === localDateString();
                return <button type="button" key={key} className={[
                  styles.dayCell,
                  date.getMonth() !== month.getMonth() ? styles.otherMonth : "",
                  key === selectedDate ? styles.selectedDay : "",
                  isToday ? styles.today : "",
                ].filter(Boolean).join(" ")} onClick={() => setSelectedDate(key)}>
                  {date.getDate()}
                  {(hasEvent || hasMilestone) && <i className={hasMilestone ? styles.milestoneDot : styles.eventDot} />}
                </button>;
              })}
            </div>
            <div className={styles.legend}><span><i className={styles.eventDot} /> Sự kiện</span><span><i className={styles.milestoneDot} /> Mốc thai kỳ</span></div>
          </div>

          <div className={styles.agendaCard}>
            <div className={styles.agendaTitle}><div><span className={styles.cardKicker}>LỊCH TRONG NGÀY</span><h3>{formatDate(selectedDate)}</h3></div><button type="button" className={styles.textButton} onClick={() => setSelectedDate(localDateString())}>Hôm nay</button></div>
            {selectedMilestones.map((item) => <div className={styles.agendaItem} key={`m-${item.id}`}><span className={styles.milestoneBadge}>Mốc tuần {item.week_start}</span><div><strong>{item.title}</strong>{item.description && <p>{item.description}</p>}</div></div>)}
            {selectedEvents.map((item) => <div className={styles.agendaItem} key={item.id}><label className={styles.eventCheck}><input type="checkbox" checked={Boolean(item.is_completed)} onChange={() => runAction({ action: "toggle-event", eventId: item.id })} /><span /></label><div className={item.is_completed ? styles.completedText : ""}><strong>{item.title}</strong><small>{categoryLabel(item.category)}</small>{item.description && <p>{item.description}</p>}</div>{item.is_custom && <button type="button" className={styles.deleteButton} onClick={() => runAction({ action: "delete-event", eventId: item.id })} aria-label="Xóa sự kiện">×</button>}</div>)}
            {!selectedEvents.length && !selectedMilestones.length && <p className={styles.muted}>Chưa có lịch trong ngày này.</p>}
          </div>

          <form className={styles.formCard} onSubmit={addEvent}>
            <div className={styles.sectionHeading}><div><span className={styles.cardKicker}>THÊM LỊCH RIÊNG</span><h2>Ghi chú một sự kiện</h2></div></div>
            <label className={styles.fieldLabel}>Tên sự kiện<input type="text" value={newEventTitle} onChange={(e) => setNewEventTitle(e.target.value)} placeholder="Ví dụ: Lịch khám thai" maxLength="255" required /></label>
            <div className={styles.inlineFields}>
              <label className={styles.fieldLabel}>Ngày<input type="date" value={newEventDate} onChange={(e) => setNewEventDate(e.target.value)} required /></label>
              <label className={styles.fieldLabel}>Loại sự kiện<select value={newEventCategory} onChange={(e) => setNewEventCategory(e.target.value)}><option value="CHECKUP">Khám thai</option><option value="ULTRASOUND">Siêu âm</option><option value="TEST">Xét nghiệm</option><option value="VACCINATION">Tiêm chủng</option><option value="PREPARATION">Chuẩn bị</option><option value="OTHER">Khác</option></select></label>
            </div>
            <label className={styles.fieldLabel}>Mô tả<input type="text" value={newEventDescription} onChange={(e) => setNewEventDescription(e.target.value)} placeholder="Ghi chú thêm (không bắt buộc)" /></label>
            <button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? "Đang lưu..." : "Lưu sự kiện"}</button>
          </form>
        </>
      )}
    </>
  );
}
