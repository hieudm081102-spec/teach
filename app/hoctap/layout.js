import FloatingPomodoro from "@/components/pomodoro/FloatingPomodoro";

// Layout giữ nguyên widget khi chuyển giữa các trang trong khu Học Tập.
export default function HocTapLayout({ children }) {
  return (
    <>
      {children}
      <FloatingPomodoro />
    </>
  );
}
