export const KEY = "daycon_pomodoro";

export function load() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
}

export const msLeft = (s) => (s.status === "running" ? Math.max(0, s.endTime - Date.now()) : s.remaining);
export const spentSeconds = (s) => Math.max(0, Math.round((s.planned * 60000 - msLeft(s)) / 1000));

export async function api(method, body) {
  const res = await fetch("/api/pomodoro", {
    method,
    cache: "no-store",
    keepalive: method !== "GET",
    headers: body && { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Lỗi kết nối."), { status: res.status });
  return data;
}

// Gọi trước khi đăng xuất: đóng phiên đang chạy rồi xóa trạng thái trên máy.
export async function endPomodoroBeforeLogout() {
  const s = load();
  if (s?.sessionId && s.status !== "idle") {
    await api("PATCH", { id: s.sessionId, status: "INTERRUPTED", actualSeconds: spentSeconds(s) }).catch(() => {});
  }
  try { localStorage.removeItem(KEY); } catch {}
}
