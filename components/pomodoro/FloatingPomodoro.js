"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { KEY, api, load, msLeft, save, spentSeconds } from "./store";
import css from "./pomodoro.module.css";

const DEFAULTS = {
  focus_minutes: 25, short_break_minutes: 5, long_break_minutes: 15, cycles_before_long_break: 4,
  auto_start_break: false, auto_start_focus: false, sound_enabled: true,
};
const PHASES = {
  FOCUS: { tab: "Pomodoro", label: "Tập trung", field: "focus_minutes", color: "#E35252", icon: "timer" },
  SHORT_BREAK: { tab: "Nghỉ ngắn", label: "Nghỉ ngắn", field: "short_break_minutes", color: "#FC9E42", icon: "coffee" },
  LONG_BREAK: { tab: "Nghỉ dài", label: "Nghỉ dài", field: "long_break_minutes", color: "#FB7B52", icon: "chair" },
};
const ICONS = {
  timer: "M12 8v5l3 2M9 2h6M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16z",
  coffee: "M4 8h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 10h1a3 3 0 0 1 0 6h-2M8 2v3M12 2v3",
  chair: "M6 10V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4M4 10a2 2 0 0 1 2 2v2h12v-2a2 2 0 1 1 3 2v4H3v-4a2 2 0 0 1 1-4zM6 18v2M18 18v2",
  play: "M8 5l11 7-11 7z",
  pause: "M8 5v14M16 5v14",
  expand: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  collapse: "M6 9l6 6 6-6",
  reset: "M4 4v6h6M5 10a8 8 0 1 1-1 5",
  skip: "M5 5l10 7-10 7zM19 5v14",
  gear: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4",
};

function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

// Mỗi chữ số một ô cố định để đồng hồ không rung khi đổi số.
function Time({ ms, className }) {
  const total = Math.ceil(ms / 1000);
  const text = `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  return (
    <span className={`${css.time} ${className}`} role="timer" aria-label={text}>
      {[...text].map((c, i) => <span key={i} className={c === ":" ? css.colon : css.digit}>{c}</span>)}
    </span>
  );
}

function idle(type, settings, completed, userId, notice = "") {
  const planned = settings[PHASES[type].field];
  return { userId, type, completed, planned, remaining: planned * 60000, status: "idle", endTime: null, sessionId: null, key: null, notice };
}

export default function FloatingPomodoro() {
  const [s, setS] = useState(null);
  const [settings, setSettings] = useState(DEFAULTS);
  const [draft, setDraft] = useState(null);
  const [open, setOpen] = useState(false);
  const [confirmTab, setConfirmTab] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [, setTick] = useState(0);

  const state = useRef(null);
  const config = useRef(DEFAULTS);
  const ids = useRef(new Map()); // key của phiên -> Promise<id trong database>
  const audio = useRef(null);

  const commit = useCallback((next) => {
    state.current = next;
    setS(next);
    save(next);
  }, []);

  const unlockAudio = () => {
    try {
      audio.current ??= new (window.AudioContext || window.webkitAudioContext)();
      audio.current.resume();
    } catch {}
  };

  const beep = () => {
    const ctx = audio.current;
    if (!ctx) return;
    [0, 0.25, 0.5].forEach((delay, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = ctx.currentTime + delay;
      osc.frequency.value = [660, 784, 988][i];
      gain.gain.setValueAtTime(0.15, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.22);
    });
  };

  // Ghi database ở nền: đồng hồ không chờ mạng.
  const record = useCallback((cur, status, endedAt) => {
    if (!cur.userId || !cur.key) return;
    const actualSeconds = status === "COMPLETED" ? cur.planned * 60 : spentSeconds(cur);
    Promise.resolve(cur.sessionId ?? ids.current.get(cur.key))
      .then((id) => id && api("PATCH", { id, status, actualSeconds, endedAt }))
      .catch((e) => setError(e.message));
  }, []);

  const start = useCallback((from) => {
    setError("");
    const cycles = config.current.cycles_before_long_break;
    const done = from.type === "FOCUS" ? from.completed : Math.max(0, from.completed - 1);
    const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    commit({ ...from, status: "running", endTime: Date.now() + from.remaining, key, sessionId: null, notice: "" });
    if (!from.userId) return;
    const request = api("POST", { type: from.type, plannedMinutes: from.planned, cycle: (done % cycles) + 1 })
      .then(({ id }) => {
        if (state.current?.key === key) commit({ ...state.current, sessionId: id });
        return id;
      })
      .catch((e) => { setError(e.message); return null; });
    ids.current.set(key, request);
  }, [commit]);

  const nextPhase = useCallback((cur, finished) => {
    const cfg = config.current;
    if (cur.type !== "FOCUS") return idle("FOCUS", cfg, cur.completed, cur.userId, finished ? "Hết giờ nghỉ. Mình học tiếp nhé!" : "");
    const completed = cur.completed + (finished ? 1 : 0);
    const long = finished && completed % cfg.cycles_before_long_break === 0;
    return idle(long ? "LONG_BREAK" : "SHORT_BREAK", cfg, completed, cur.userId,
      finished ? "Con đã hoàn thành một phiên tập trung!" : "");
  }, []);

  const check = useCallback(() => {
    const cur = load() ?? state.current; // tab khác có thể đã xử lý xong
    if (cur?.status !== "running" || Date.now() < cur.endTime) return setTick((t) => t + 1);
    record(cur, "COMPLETED", cur.endTime);
    const next = nextPhase(cur, true);
    commit(next);
    setOpen(true);
    if (config.current.sound_enabled) beep();
    const auto = next.type === "FOCUS" ? config.current.auto_start_focus : config.current.auto_start_break;
    // Không tự chạy nếu phiên đã kết thúc từ lâu (đóng máy, rời khu Học Tập).
    if (auto && Date.now() - cur.endTime < 60000) {
      start(next);
      commit({ ...state.current, notice: next.notice });
    }
  }, [commit, nextPhase, record, start]);

  // Tải cài đặt và khôi phục phiên sau khi F5 / quay lại khu Học Tập.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const stored = load();
      let userId = null;
      let cfg = DEFAULTS;
      try {
        const data = await api("GET");
        userId = data.userId;
        cfg = { ...DEFAULTS, ...data.settings };
      } catch (e) {
        if (e.status !== 401) {
          userId = stored?.userId ?? null;
          if (!cancelled) setError(e.message);
        }
      }
      if (cancelled) return;
      config.current = cfg;
      setSettings(cfg);
      const mine = stored && stored.userId === userId;
      let next = mine ? stored : idle("FOCUS", cfg, 0, userId);
      if (next.status === "idle") next = idle(next.type, cfg, next.completed, userId, next.notice);
      commit(next);
      check();
    })();
    const sync = (e) => {
      if (e.key !== KEY || !e.newValue) return;
      state.current = JSON.parse(e.newValue);
      setS(state.current);
    };
    window.addEventListener("storage", sync);
    return () => { cancelled = true; window.removeEventListener("storage", sync); };
  }, [check, commit]);

  // Interval chỉ để vẽ lại; thời gian luôn tính từ endTime.
  useEffect(() => {
    if (s?.status !== "running") return;
    const interval = setInterval(check, 250);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(interval); document.removeEventListener("visibilitychange", check); };
  }, [s?.status, s?.key, check]);

  if (!s) return <div className={css.dock}><div className={css.pill} role="status">Đang tải đồng hồ…</div></div>;

  const phase = PHASES[s.type];
  const ms = msLeft(s);
  const running = s.status === "running";

  const toggle = () => {
    unlockAudio();
    if (running) {
      const paused = { ...s, status: "paused", remaining: ms, endTime: null };
      commit(paused);
      record(paused, "IN_PROGRESS");
    } else if (s.status === "paused") {
      commit({ ...s, status: "running", endTime: Date.now() + s.remaining });
    } else {
      start(s);
      setOpen(false);
    }
  };

  const leave = (next) => {
    if (s.status !== "idle") record(s, "INTERRUPTED");
    setConfirmTab(null);
    commit(next);
  };

  const pickTab = (type) => {
    if (type === s.type) return setConfirmTab(null);
    if (s.status !== "idle" && confirmTab !== type) return setConfirmTab(type);
    leave(idle(type, settings, s.completed, s.userId));
  };

  const saveSettings = async () => {
    const cfg = { ...draft };
    for (const key of ["focus_minutes", "short_break_minutes", "long_break_minutes", "cycles_before_long_break"]) {
      cfg[key] = Number(cfg[key]);
    }
    const max = { focus_minutes: 180, short_break_minutes: 60, long_break_minutes: 120, cycles_before_long_break: 12 };
    if (Object.entries(max).some(([k, m]) => !Number.isInteger(cfg[k]) || cfg[k] < 1 || cfg[k] > m)) {
      return setError("Phút tập trung 1–180, nghỉ ngắn 1–60, nghỉ dài 1–120, chu kỳ 1–12.");
    }
    setSaving(true);
    setError("");
    try {
      if (s.userId) await api("PUT", cfg);
      config.current = cfg;
      setSettings(cfg);
      setDraft(null);
      if (state.current.status === "idle") {
        const cur = state.current;
        commit(idle(cur.type, cfg, cur.completed, cur.userId));
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const mainLabel = running ? "Tạm dừng" : s.status === "paused" ? "Tiếp tục" : "Bắt đầu";

  return (
    <div className={css.dock} style={{ "--accent": phase.color }}>
      {!open ? (
        <div className={css.pill} role="region" aria-label="Đồng hồ Pomodoro">
          <span className={css.badge}><Icon name="timer" /></span>
          <Time ms={ms} className={css.small} />
          <button className={css.round} onClick={toggle} aria-label={mainLabel}><Icon name={running ? "pause" : "play"} /></button>
          <button className={css.round} onClick={() => setOpen(true)} aria-label="Mở rộng"><Icon name="expand" /></button>
        </div>
      ) : (
        <section className={css.card} aria-label="Pomodoro" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <header className={css.head}>
            <strong>Pomodoro</strong>
            <span>
              <button className={css.round} aria-label="Cài đặt" aria-expanded={!!draft}
                onClick={() => setDraft(draft ? null : { ...settings })}><Icon name="gear" /></button>
              <button className={css.round} aria-label="Thu nhỏ" onClick={() => setOpen(false)}><Icon name="collapse" /></button>
            </span>
          </header>

          <div className={css.tabs} role="tablist">
            {Object.entries(PHASES).map(([type, p]) => (
              <button key={type} role="tab" aria-selected={type === s.type} onClick={() => pickTab(type)}>
                <Icon name={p.icon} />{p.tab}
              </button>
            ))}
          </div>
          {confirmTab && <p className={css.note} role="status">Phiên đang dở sẽ dừng. Bấm “{PHASES[confirmTab].tab}” lần nữa để đổi.</p>}
          {s.notice && <p className={css.done} role="status">{s.notice}</p>}

          <Time ms={ms} className={css.big} />
          <p className={css.status}>
            {phase.label}{s.status === "paused" && " (đang tạm dừng)"} · Đã xong {s.completed} phiên
          </p>
          <progress className={css.bar} max={s.planned * 60000} value={s.planned * 60000 - ms} aria-label="Tiến trình" />

          <div className={css.controls}>
            <button onClick={() => leave(idle(s.type, settings, s.completed, s.userId))}><Icon name="reset" />Đặt lại</button>
            <button className={css.primary} onClick={toggle}><Icon name={running ? "pause" : "play"} />{mainLabel}</button>
            <button onClick={() => leave(nextPhase(s, false))}><Icon name="skip" />Bỏ qua</button>
          </div>

          {draft && (
            <div className={css.settings}>
              {[["focus_minutes", "Tập trung (phút)"], ["short_break_minutes", "Nghỉ ngắn (phút)"],
                ["long_break_minutes", "Nghỉ dài (phút)"], ["cycles_before_long_break", "Số phiên trước khi nghỉ dài"]].map(([k, label]) => (
                <label key={k}>{label}
                  <input type="number" min="1" inputMode="numeric" value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
                </label>
              ))}
              {[["auto_start_break", "Tự bắt đầu giờ nghỉ"], ["auto_start_focus", "Tự bắt đầu giờ tập trung"],
                ["sound_enabled", "Âm thanh khi hết giờ"]].map(([k, label]) => (
                <label key={k}>{label}
                  <input type="checkbox" checked={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.checked })} />
                </label>
              ))}
              <button className={css.primary} onClick={saveSettings} disabled={saving}>{saving ? "Đang lưu…" : "Lưu cài đặt"}</button>
            </div>
          )}
          {!s.userId && !error && <p className={css.note}>Đăng nhập để lưu phiên học và cài đặt.</p>}
          {error && <p className={css.error} role="alert">{error}</p>}
        </section>
      )}
    </div>
  );
}
