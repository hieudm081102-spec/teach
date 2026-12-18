import { NextResponse } from "next/server";
import { randomBytes, createHash } from "crypto";
import { authQuery } from "@/lib/auth-db";

export async function POST(request) {
  try {
    const body = await request.json();

    const username = body.username?.trim();
    const password = body.password;
    const remember = body.remember === true;

    if (!username || typeof password !== "string" || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Vui lòng nhập username và password.",
        },
        { status: 400 }
      );
    }

    // Tìm tài khoản
    const result = await authQuery(
      `SELECT id, username, password
       FROM users
       WHERE LOWER(username) = LOWER($1)
       LIMIT 1`,
      [username]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Username hoặc password không chính xác.",
        },
        { status: 401 }
      );
    }

    const user = result.rows[0];

    // Giữ nguyên cách kiểm tra mật khẩu hiện tại của dự án
    if (user.password !== password) {
      return NextResponse.json(
        {
          success: false,
          message: "Username hoặc password không chính xác.",
        },
        { status: 401 }
      );
    }

    // Tạo session token ngẫu nhiên
    const token = randomBytes(32).toString("hex");

    // Chỉ lưu mã băm token vào database
    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    // Session phía database có thời hạn 7 ngày
    const expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    );

    await authQuery(
      `INSERT INTO sessions (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [user.id, tokenHash, expiresAt]
    );

    const response = NextResponse.json({
      success: true,
      message: "Đăng nhập thành công.",
      user: {
        id: user.id,
        username: user.username,
      },
    });

    // Có ghi nhớ: cookie tồn tại 7 ngày.
    // Không ghi nhớ: cookie phiên, trình duyệt sẽ xóa khi đóng.
    response.cookies.set("daycon_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      ...(remember ? { expires: expiresAt } : {}),
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Đã xảy ra lỗi khi đăng nhập.",
      },
      { status: 500 }
    );
  }
}
