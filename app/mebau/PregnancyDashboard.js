
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import styles from "./pregnancy.module.css";
import {
  addDays,
  dateOnly,
  getDaysUntilDue,
  getDueDate,
  getPregnancyAge,
  localDateString,
} from "@/lib/pregnancy-utils";
import BabyTab from "./components/BabyTab";
import MotherTab from "./components/MotherTab";
import CalendarTab from "./components/CalendarTab";
import ProfileModal from "./components/ProfileModal";
import LookupModal from "./components/LookupModal";

const TABS = [
  { id: "baby", label: "Bé", icon: "♡" },
  { id: "mother", label: "Mẹ", icon: "✿" },
  { id: "calendar", label: "Bảng Lịch", icon: "▦" },
];

const EMPTY_DATA = {
  profile: null,
  latestWeight: null,
  weightHistory: [],
  events: [],
  milestones: [],
  fetalWeek: null,
  foods: [],
  foodsReady: true,
  diary: [],
  diaryReady: true,
};

export default function PregnancyDashboard() {
  const [tab, setTab] = useState("baby");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [needLogin, setNeedLogin] = useState(false);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [lookupType, setLookupType] = useState(null);

  // Tải dữ liệu từ API /api/pregnancy (Neon).
  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);

    try {
      const response = await fetch("/api/pregnancy", {
        cache: "no-store",
      });

      const result = await response.json().catch(() => ({}));

      if (response.status === 401) {
        setNeedLogin(true);
        setData(EMPTY_DATA);
        return false;
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Không thể tải dữ liệu."
        );
      }

      setNeedLogin(false);
      setError("");
      setData({ ...EMPTY_DATA, ...result });

      return true;
    } catch (err) {
      setError(
        err.message || "Có lỗi xảy ra khi tải dữ liệu."
      );
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  // Lần đầu vào trang: tải dữ liệu.
  useEffect(() => {
    const timer = setTimeout(() => {
      loadData({ silent: true });
    }, 0);

    return () => clearTimeout(timer);
  }, [loadData]);

  // Thông báo thành công tự tắt sau vài giây.
  useEffect(() => {
    if (!notice) return undefined;

    const timer = setTimeout(() => {
      setNotice("");
    }, 3500);

    return () => clearTimeout(timer);
  }, [notice]);

  // Gửi thao tác ghi dữ liệu.
  // Thành công thì tải lại dữ liệu mới nhất.
  const postAction = useCallback(async (payload) => {
    try {
      const response = await fetch("/api/pregnancy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success === false) {
        return {
          ok: false,
          message:
            result.message || "Không thể lưu dữ liệu.",
        };
      }

      await loadData({ silent: true });

      return { ok: true };
    } catch {
      return {
        ok: false,
        message:
          "Không thể kết nối máy chủ. Mẹ vui lòng thử lại.",
      };
    }
  }, [loadData]);

  // Phiên bản dùng cho cân nặng / lịch.
  const runAction = useCallback(async (payload) => {
    setSaving(true);
    setError("");

    const result = await postAction(payload);

    setSaving(false);

    if (!result.ok) {
      setError(result.message);
    }

    return result.ok;
  }, [postAction]);

  // MỞ MODAL NGAY LẬP TỨC.
  // Không gọi lại API mỗi lần mở hồ sơ.
  function openProfileModal() {
    if (needLogin) return;

    setModalOpen(true);
  }

  const closeProfileModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const closeLookupModal = useCallback(() => {
    setLookupType(null);
  }, []);

  // Lưu hồ sơ thai kỳ.
  async function saveProfile(values) {
    const result = await postAction({
      action: "save-profile",
      ...values,
    });

    if (result.ok) {
      setModalOpen(false);
      setNotice("Đã lưu hồ sơ thai kỳ.");
    }

    return result;
  }

  // Dữ liệu dùng chung cho cả Bé và Mẹ.
  const profile = data?.profile || null;
  const lmp = profile?.last_period_date;

  const age = useMemo(() => {
    const result = lmp ? getPregnancyAge(lmp) : null;

    return result && !result.isFuture ? result : null;
  }, [lmp]);

  const dueDate = age ? getDueDate(lmp) : null;
  const daysRemaining = age
    ? getDaysUntilDue(lmp)
    : null;

  // Mốc thai kỳ quy ra ngày theo LMP.
  const markers = useMemo(() => {
    if (!dateOnly(lmp)) return [];

    return (data?.milestones || [])
      .map((milestone) => ({
        ...milestone,
        date: addDays(
          lmp,
          (Number(milestone.week_start) - 1) * 7 +
            Number(milestone.day_offset || 0)
        ),
      }))
      .filter((milestone) => milestone.date);
  }, [data?.milestones, lmp]);

  // Lịch sắp tới gần nhất.
  const upcoming = useMemo(() => {
    if (!profile) return null;

    const today = localDateString();

    const items = [
      ...(data?.events || [])
        .filter(
          (e) =>
            !e.is_completed &&
            dateOnly(e.event_date) >= today
        )
        .map((e) => ({
          kind: "event",
          title: e.title,
          date: dateOnly(e.event_date),
          category: e.category,
        })),

      ...markers
        .filter((m) => m.date >= today)
        .map((m) => ({
          kind: "milestone",
          title: m.title,
          date: m.date,
          category: m.category,
        })),
    ];

    items.sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (a.kind === "event" ? -1 : 1)
    );

    return items[0] || null;
  }, [profile, data?.events, markers]);

  if (loading && !data) {
    return (
      <main className={styles.page}>
        <div className={styles.loading}>
          Đang tải dữ liệu thai kỳ...
        </div>
      </main>
    );
  }

  const view = data || EMPTY_DATA;

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.pageHeader}>
          <div>
            <span className={styles.eyebrow}>
              DAYCON · HÀNH TRÌNH THAI KỲ
            </span>

            <h1>Chăm sóc mẹ và bé</h1>

            <p>
              Theo dõi những thay đổi nhỏ trong suốt thai kỳ.
            </p>
          </div>

          <button
            type="button"
            className={styles.headerFlower}
            onClick={openProfileModal}
            aria-label="Mở hồ sơ thai kỳ"
            title="Hồ sơ thai kỳ"
          >
            ✿
          </button>
        </header>

        {needLogin && (
          <div className={styles.error} role="alert">
            Vui lòng <Link href="/login">đăng nhập</Link>{" "}
            để sử dụng Mẹ Bầu.
          </div>
        )}

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <section
          className={`${styles.tabContent} ${
            tab !== "baby" ? styles.tabHidden : ""
          }`}
        >
          <BabyTab
            profile={profile}
            age={age}
            daysRemaining={daysRemaining}
            fetal={view.fetalWeek}
            onOpenProfile={openProfileModal}
          />
        </section>

        <section
          className={`${styles.tabContent} ${
            tab !== "mother" ? styles.tabHidden : ""
          }`}
        >
          <MotherTab
            profile={profile}
            age={age}
            dueDate={dueDate}
            latestWeight={view.latestWeight}
            weightHistory={view.weightHistory}
            upcoming={upcoming}
            foods={view.foods}
            foodsReady={view.foodsReady}
            diary={view.diary}
            diaryReady={view.diaryReady}
            motherChanges={view.fetalWeek?.mother_changes}
            saving={saving}
            runAction={runAction}
            postAction={postAction}
            onOpenProfile={openProfileModal}
            onOpenFoodLookup={() => setLookupType("food")}
            onOpenVitaminLookup={() => setLookupType("vitamins")}
          />
        </section>

        <section
          className={`${styles.tabContent} ${
            tab !== "calendar" ? styles.tabHidden : ""
          }`}
        >
          <CalendarTab
            profile={profile}
            events={view.events}
            markers={markers}
            saving={saving}
            runAction={runAction}
          />
        </section>
      </div>

      {notice && (
        <div className={styles.toast} role="status">
          {notice}
        </div>
      )}

      {lookupType && (
        <LookupModal type={lookupType} onClose={closeLookupModal} />
      )}

      {modalOpen && (
        <ProfileModal
          profile={profile}
          latestWeight={view.latestWeight}
          onClose={closeProfileModal}
          onSave={saveProfile}
        />
      )}

      <nav
        className={styles.bottomNav}
        aria-label="Mẹ Bầu"
      >
        {TABS.map((item) => (
          <button
            type="button"
            key={item.id}
            className={
              tab === item.id ? styles.activeTab : ""
            }
            onClick={() => setTab(item.id)}
            aria-current={
              tab === item.id ? "page" : undefined
            }
          >
            <span className={styles.tabIcon}>
              {item.icon}
            </span>

            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </main>
  );
}
