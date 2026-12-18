
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./login.css";

export default function LoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          password,
          remember,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Tên đăng nhập hoặc mật khẩu không đúng.");
        return;
      }

      router.push("/");
      router.refresh();

    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-container">

        {/* LOGO */}
        <Link href="/" className="login-logo">
          <span>
            Daycon<span className="logo-dot">.</span>
          </span>
        </Link>

        {/* WELCOME */}
        <div className="login-welcome">
          <p className="login-welcome-label">
            WELCOME BACK TO DAYCON
          </p>

          <h1>Chào mừng bạn trở lại!</h1>

          <p>
            Đăng nhập để tiếp tục hành trình học tập của bạn.
          </p>
        </div>

        {/* LOGIN FORM */}
        <div className="login-card">

          <h2>Đăng nhập</h2>

          <p className="login-description">
            Nhập thông tin tài khoản của bạn.
          </p>

          <form
            onSubmit={handleLogin}
            className="login-form"
          >

            {/* USERNAME */}
            <div className="login-field">
              <label>Username</label>

              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập username"
                autoComplete="username"
                required
              />
            </div>

            {/* PASSWORD */}
            <div className="login-field">
              <label>Password</label>

              <div className="login-input-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  autoComplete="current-password"
                  className="login-password-input"
                  required
                />

                <button
                  type="button"
                  className="login-show-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Ẩn" : "Hiện"}
                </button>
              </div>
            </div>

            {/* REMEMBER LOGIN */}
            <label
              className="login-remember"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "9px",
                margin: "4px 0 16px",
                fontSize: "14px",
                color: "#555",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                style={{
                  width: "16px",
                  height: "16px",
                  accentColor: "#16a36a",
                  cursor: "pointer",
                }}
              />
              <span>Ghi nhớ đăng nhập</span>
            </label>

            {/* ERROR */}
            {error && (
              <p className="login-error">
                {error}
              </p>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              className="login-button"
              disabled={loading}
            >
              {loading
                ? "Đang đăng nhập..."
                : "Đăng nhập"}
            </button>

          </form>

          {/* REGISTER LINK */}
          <p className="login-register">
            Chưa có tài khoản?

            <Link href="/register">
              Đăng ký ngay
            </Link>
          </p>

        </div>

        {/* FOOTER */}
        <p className="login-footer">
          DAYCON · LEARN SOMETHING NEW
        </p>

      </div>
    </main>
  );
}
