
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "./register.css";

export default function RegisterPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Mật khẩu nhập lại không khớp.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Đăng ký thất bại.");
        return;
      }

      router.push("/login");
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="register-page">
      <div className="register-container">

        <Link href="/" className="register-logo">
          <span>
            Daycon<span>.</span>
          </span>
        </Link>

        <div className="register-welcome">
          <p className="register-welcome-label">
            WELCOME TO DAYCON
          </p>

          <h1>Bắt đầu hành trình mới!</h1>

          <p>
            Tạo tài khoản để lưu lại hành trình học tập của bạn.
          </p>
        </div>

        <div className="register-card">
          <h2>Tạo tài khoản</h2>

          <p className="register-description">
            Điền thông tin bên dưới để đăng ký.
          </p>

          <form
            onSubmit={handleRegister}
            className="register-form"
          >
            <div className="register-field">
              <label>Username</label>

              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập username"
                autoComplete="username"
                required
              />
            </div>

            <div className="register-field">
              <label>Password</label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                autoComplete="new-password"
                required
              />
            </div>

            <div className="register-field">
              <label>Nhập lại password</label>

              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
                required
              />
            </div>

            {error && (
              <p className="register-error">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="register-button"
            >
              {loading
                ? "Đang tạo tài khoản..."
                : "Tạo tài khoản"}
            </button>
          </form>

          <p className="register-login">
            Đã có tài khoản?

            <Link href="/login">
              Đăng nhập
            </Link>
          </p>
        </div>

        <p className="register-footer">
          DAYCON · LEARN SOMETHING NEW
        </p>

      </div>
    </main>
  );
}
