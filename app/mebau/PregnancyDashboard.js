"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./pregnancy.module.css";

const TABS = [
  { id: "baby", label: "Bé", icon: "♡" },
  { id: "mother", label: "Mẹ", icon: "✿" },
  { id: "calendar", label: "Bảng Lịch", icon: "▦" },
];

function dateOnly(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function localDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(value, days) {
  if (!value) return null;
  const [y, m, d] = dateOnly(value).split("-").map(Number);
  const date = new Date(y, m - 1, d + days);
  return localDateString(date);
}

function formatDate(value) {
  if (!value) return "Chưa cập nhật";
  const [y, m, d] = dateOnly(value).split("-").map(Number);
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}

function getPregnancyAge(lmp) {
  if (!lmp) return null;
  const [y, m, d] = dateOnly(lmp).split("-").map(Number);
  const start = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.max(0, Math.floor((today - start) / 86400000));
  return { weeks: Math.floor(days / 7), days: days % 7, totalDays: days };
}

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

function eventDate(value) {
  return dateOnly(value);
}

export default function PregnancyDashboard() {
  const [tab, setTab] = useState("baby");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [lastPeriodDate, setLastPeriodDate] = useState("");
  const [cycleLength, setCycleLength] = useState("28");
  const [currentWeight, setCurrentWeight] = useState("");
  const [weightDate, setWeightDate] = useState(localDateString());
  const [weightNote, setWeightNote] = useState("");
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(localDateString());
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventDate, setNewEventDate] = useState(localDateString());
  const [newEventCategory, setNewEventCategory] = useState("CHECKUP");
  const [newEventDescription, setNewEventDescription] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/pregnancy", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Không thể tải dữ liệu.");
      setData(result);
      if (result.profile) {
        setLastPeriodDate(dateOnly(result.profile.last_period_date));
        setCycleLength(String(result.profile.cycle_length || 28));
        setCurrentWeight(result.latestWeight?.weight ? String(result.latestWeight.weight) : "");
      }
    } catch (err) {
      setError(err.message || "Có lỗi xảy ra khi tải dữ liệu.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const profile = data?.profile || null;
  const age = useMemo(() => getPregnancyAge(profile?.last_period_date), [profile?.last_period_date]);
  const dueDate = profile?.due_date || (profile?.last_period_date
    ? addDays(profile.last_period_date, 280 + Number(profile.cycle_length || 28) - 28)
    : null);
  const daysRemaining = dueDate
    ? Math.max(0, Math.ceil((new Date(`${dateOnly(dueDate)}T00:00:00`) - new Date(`${localDateString()}T00:00:00`)) / 86400000))
    : null;
  const fetal = data?.fetalWeek;
  const latestWeight = data?.latestWeight;

  async function sendAction(payload) {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/pregnancy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Không thể lưu dữ liệu.");
      await loadData();
      return true;
    } catch (err) {
      setError(err.message || "Không thể lưu dữ liệu.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    const ok = await sendAction({
      action: "save-profile",
      lastPeriodDate,
      cycleLength,
      currentWeight,
      weightDate,
      weightNote,
    });
    if (ok) setTab("baby");
  }

  async function addWeight(event) {
    event.preventDefault();
    const ok = await sendAction({
      action: "add-weight",
      weight: currentWeight,
      recordedDate: weightDate,
      note: weightNote,
    });
    if (ok) {
      setWeightNote("");
    }
  }

  async function addEvent(event) {
    event.preventDefault();
    const ok = await sendAction({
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

  const calendarCells = useMemo(() => getMonthCells(month), [month]);
  const markers = useMemo(() => {
    if (!profile?.last_period_date) return [];
    return (data?.milestones || []).map((milestone) => ({
      ...milestone,
      date: addDays(profile.last_period_date, (Number(milestone.week_start) - 1) * 7 + Number(milestone.day_offset || 0)),
      type: "milestone",
    }));
  }, [data?.milestones, profile?.last_period_date]);

  const selectedEvents = (data?.events || []).filter((item) => eventDate(item.event_date) === selectedDate);
  const selectedMilestones = markers.filter((item) => item.date === selectedDate);

  const categoryLabel = (category) => ({
    CHECKUP: "Khám thai",
    ULTRASOUND: "Siêu âm",
    TEST: "Xét nghiệm",
    VACCINATION: "Tiêm chủng",
    PREPARATION: "Chuẩn bị",
    OTHER: "Khác",
  }[category] || "Sự kiện");

  if (loading && !data) {
    return <main className={styles.page}><div className={styles.loading}>Đang tải dữ liệu thai kỳ...</div></main>;
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.pageHeader}>
          <div>
            <span className={styles.eyebrow}>DAYCON · HÀNH TRÌNH THAI KỲ</span>
            <h1>Chăm sóc mẹ và bé</h1>
            <p>Theo dõi những thay đổi nhỏ trong suốt thai kỳ.</p>
          </div>
          <div className={styles.headerFlower} aria-hidden="true">✿</div>
        </header>

        {error && <div className={styles.error} role="alert">{error}</div>}

        {!profile && !loading && (
          <section className={styles.setupNotice}>
            <div className={styles.setupIcon}>♡</div>
            <div>
              <h2>Bắt đầu hồ sơ thai kỳ</h2>
              <p>Nhập ngày đầu kỳ kinh cuối để Daycon tính tuổi thai và ngày dự sinh.</p>
            </div>
            <button type="button" className={styles.primaryButton} onClick={() => setTab("mother")}>Tạo hồ sơ</button>
          </section>
        )}

        {tab === "baby" && (
          <section className={styles.tabContent}>
            <div className={styles.babyHero}>
              <div className={styles.babyCopy}>
                <span className={styles.cardKicker}>HÀNH TRÌNH CỦA BÉ</span>
                {age ? (
                  <>
                    <h2>Tuần thai thứ <strong>{age.weeks + 1}</strong></h2>
                    <p>Bé đang lớn lên từng ngày. Mẹ hãy dành chút thời gian theo dõi những thay đổi của con nhé.</p>
                    <div className={styles.heroStats}>
                      <div><strong>{age.weeks}w {age.days}d</strong><span>Tuổi thai</span></div>
                      <div><strong>{daysRemaining}</strong><span>Ngày đến dự sinh</span></div>
                    </div>
                  </>
                ) : (
                  <>
                    <h2>Chào mừng mẹ đến với Daycon</h2>
                    <p>Thêm ngày đầu kỳ kinh cuối để xem tuổi thai, ngày dự sinh và thông tin phát triển của bé.</p>
                    <button type="button" className={styles.primaryButton} onClick={() => setTab("mother")}>Thêm thông tin thai kỳ</button>
                  </>
                )}
              </div>
              <div className={styles.babyArt}>
                {fetal?.image_url ? (
                  <img src={fetal.image_url} alt={`Hình minh họa thai nhi tuần ${fetal.week}`} />
                ) : (
                  <div className={styles.babyPlaceholder} aria-label="Minh họa em bé">♡</div>
                )}
                {fetal?.fruit_comparison && <span className={styles.fruitTag}>≈ {fetal.fruit_comparison}</span>}
              </div>
            </div>

            {profile && (
              <>
                <div className={styles.quickGrid}>
                  <article className={styles.infoCard}><span>Ngày dự sinh</span><strong>{formatDate(dueDate)}</strong><small>Có thể thay đổi theo siêu âm</small></article>
                  <article className={styles.infoCard}><span>Ngày đầu kỳ kinh cuối</span><strong>{formatDate(profile.last_period_date)}</strong><small>Thông tin hồ sơ của mẹ</small></article>
                  <article className={styles.infoCard}><span>Cân nặng gần nhất</span><strong>{latestWeight?.weight ? `${latestWeight.weight} kg` : "Chưa cập nhật"}</strong><small>{latestWeight ? formatDate(latestWeight.recorded_date) : "Mẹ có thể thêm ở tab Mẹ"}</small></article>
                </div>

                <div className={styles.sectionHeading}><div><span className={styles.cardKicker}>MỖI TUẦN MỘT ĐIỀU MỚI</span><h2>Bé phát triển thế nào?</h2></div></div>
                {fetal ? (
                  <div className={styles.developmentCard}>
                    <div className={styles.developmentTop}>
                      <span>Tuần {fetal.week}</span>
                      {fetal.fruit_comparison && <strong>Bé có kích thước gần bằng {fetal.fruit_comparison}</strong>}
                    </div>
                    <div className={styles.measureGrid}>
                      {(fetal.length_min != null || fetal.length_max != null) && <div><span>Chiều dài ước tính</span><strong>{fetal.length_min ?? "—"}–{fetal.length_max ?? "—"} cm</strong></div>}
                      {(fetal.weight_min != null || fetal.weight_max != null) && <div><span>Cân nặng ước tính</span><strong>{fetal.weight_min ?? "—"}–{fetal.weight_max ?? "—"} g</strong></div>}
                    </div>
                    {fetal.development && <p>{fetal.development}</p>}
                    {fetal.weekly_highlights && <p>{fetal.weekly_highlights}</p>}
                    {fetal.recommendations && <div className={styles.softNote}><strong>Gợi ý cho mẹ</strong><p>{fetal.recommendations}</p></div>}
                    {fetal.source_note && <small className={styles.sourceNote}>{fetal.source_note}</small>}
                  </div>
                ) : (
                  <div className={styles.emptyCard}>Chưa có nội dung phát triển cho tuần thai này trong cơ sở dữ liệu.</div>
                )}
              </>
            )}
          </section>
        )}

        {tab === "mother" && (
          <section className={styles.tabContent}>
            <div className={styles.motherHero}>
              <div className={styles.motherIllustration} data-trimester={age ? (age.weeks < 13 ? "1" : age.weeks < 27 ? "2" : "3") : "1"}>
                <svg viewBox="0 0 120 120" role="img" aria-label="Minh họa mẹ bầu theo giai đoạn thai kỳ">
                  <circle cx="59" cy="19" r="11" fill="#d89aaa" />
                  <path d="M48 17 Q48 3 61 7 Q73 9 70 23 Q65 15 58 14 Q54 19 48 17Z" fill="#76545f" />
                  <path d="M48 34 Q39 40 40 55 L43 76 Q46 88 39 105 L82 105 Q74 88 78 72 L82 54 Q82 40 69 34 Q60 40 48 34Z" fill="#edbeca" />
                  <path d={age?.weeks >= 27 ? "M70 48 C91 48 103 64 99 81 C96 98 81 101 68 88 L65 75Z" : age?.weeks >= 13 ? "M70 49 C85 49 93 61 89 74 C85 87 75 89 66 80 L65 69Z" : "M69 49 C80 50 85 58 82 67 C79 76 72 78 65 72 L65 63Z"} fill="#f6cbd4" stroke="#cb7087" strokeWidth="2" />
                  <path d="M46 51 Q35 65 43 77" fill="none" stroke="#cb7087" strokeWidth="4" strokeLinecap="round" />
                  <path d="M49 104 Q60 108 73 104" fill="none" stroke="#cb7087" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </div>
              <div><span className={styles.cardKicker}>MẸ CŨNG CẦN ĐƯỢC CHĂM SÓC</span><h2>Mỗi ngày mẹ khỏe, bé thêm vui</h2><p>Lưu thông tin thai kỳ và theo dõi cân nặng của mẹ theo thời gian.</p></div>
            </div>

            <form className={styles.formCard} onSubmit={saveProfile}>
              <div className={styles.sectionHeading}><div><span className={styles.cardKicker}>HỒ SƠ THAI KỲ</span><h2>{profile ? "Thông tin của mẹ" : "Tạo hồ sơ thai kỳ"}</h2></div></div>
              <label className={styles.fieldLabel}>Ngày đầu kỳ kinh cuối (LMP)<input type="date" value={lastPeriodDate} onChange={(e) => setLastPeriodDate(e.target.value)} required /></label>
              <label className={styles.fieldLabel}>Độ dài chu kỳ kinh (ngày)<input type="number" min="20" max="45" value={cycleLength} onChange={(e) => setCycleLength(e.target.value)} required /></label>
              <div className={styles.calculatedRow}>
                <div><span>Tuổi thai hiện tại</span><strong>{age ? `${age.weeks} tuần ${age.days} ngày` : "Sẽ tự tính sau khi lưu"}</strong></div>
                <div><span>Ngày dự sinh ước tính</span><strong>{lastPeriodDate ? formatDate(addDays(lastPeriodDate, 280 + Number(cycleLength || 28) - 28)) : "—"}</strong></div>
              </div>
              <label className={styles.fieldLabel}>Cân nặng hiện tại (kg)<input type="number" min="1" max="500" step="0.1" placeholder="Ví dụ: 55.5" value={currentWeight} onChange={(e) => setCurrentWeight(e.target.value)} /></label>
              <label className={styles.fieldLabel}>Ngày ghi nhận cân nặng<input type="date" value={weightDate} onChange={(e) => setWeightDate(e.target.value)} /></label>
              <label className={styles.fieldLabel}>Ghi chú cân nặng (không bắt buộc)<input type="text" value={weightNote} onChange={(e) => setWeightNote(e.target.value)} placeholder="Ví dụ: Cân vào buổi sáng" /></label>
              <button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? "Đang lưu..." : "Lưu thông tin"}</button>
            </form>

            {profile && data?.fetalWeek?.mother_changes && (
              <div className={styles.developmentCard}>
                <span className={styles.cardKicker}>THAY ĐỔI CỦA MẸ · TUẦN {age ? age.weeks + 1 : ""}</span>
                <p>{data.fetalWeek.mother_changes}</p>
              </div>
            )}

            {profile && (
              <form className={styles.formCard} onSubmit={addWeight}>
                <div className={styles.sectionHeading}><div><span className={styles.cardKicker}>NHẬT KÝ CÂN NẶNG</span><h2>Ghi nhận cân nặng mới</h2></div></div>
                <div className={styles.inlineFields}>
                  <label className={styles.fieldLabel}>Cân nặng (kg)<input type="number" min="1" max="500" step="0.1" value={currentWeight} onChange={(e) => setCurrentWeight(e.target.value)} required /></label>
                  <label className={styles.fieldLabel}>Ngày ghi nhận<input type="date" value={weightDate} onChange={(e) => setWeightDate(e.target.value)} required /></label>
                </div>
                <label className={styles.fieldLabel}>Ghi chú<input type="text" value={weightNote} onChange={(e) => setWeightNote(e.target.value)} placeholder="Không bắt buộc" /></label>
                <button className={styles.secondaryButton} type="submit" disabled={saving}>{saving ? "Đang lưu..." : "Thêm vào lịch sử"}</button>
                <div className={styles.weightList}>
                  {(data?.weightHistory || []).length ? data.weightHistory.map((item) => (
                    <div className={styles.weightRow} key={item.id}><span>{formatDate(item.recorded_date)}</span><strong>{item.weight} kg</strong>{item.note && <small>{item.note}</small>}</div>
                  )) : <p className={styles.muted}>Chưa có lịch sử cân nặng.</p>}
                </div>
              </form>
            )}
          </section>
        )}

        {tab === "calendar" && (
          <section className={styles.tabContent}>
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
                      const hasEvent = (data?.events || []).some((item) => eventDate(item.event_date) === key);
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
                  {selectedEvents.map((item) => <div className={styles.agendaItem} key={item.id}><label className={styles.eventCheck}><input type="checkbox" checked={Boolean(item.is_completed)} onChange={() => sendAction({ action: "toggle-event", eventId: item.id })} /><span /></label><div className={item.is_completed ? styles.completedText : ""}><strong>{item.title}</strong><small>{categoryLabel(item.category)}</small>{item.description && <p>{item.description}</p>}</div>{item.is_custom && <button type="button" className={styles.deleteButton} onClick={() => sendAction({ action: "delete-event", eventId: item.id })} aria-label="Xóa sự kiện">×</button>}</div>)}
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
          </section>
        )}
      </div>

      <nav className={styles.bottomNav} aria-label="Mẹ Bầu">
        {TABS.map((item) => <button type="button" key={item.id} className={tab === item.id ? styles.activeTab : ""} onClick={() => setTab(item.id)} aria-current={tab === item.id ? "page" : undefined}>
          <span className={styles.tabIcon}>{item.icon}</span><span>{item.label}</span>
        </button>)}
      </nav>
    </main>
  );
}
