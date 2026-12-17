
import { NextResponse } from "next/server";

import { authQuery } from "@/lib/auth-db";

export async function POST(request) {
  try {
    const body = await request.json();

    const username = body.username?.trim();
    const password = body.password;

    // Kiểm tra dữ liệu đầu vào
    if (!username || !password) {
      return NextResponse.json(
        { success: false, message: "Vui lòng nhập đầy đủ thông tin." },
        { status: 400 }
      );
    }

    // Kiểm tra username
    if (!/^[a-zA-Z0-9_]{4,50}$/.test(username)) {
      return NextResponse.json(
        {
          success: false,
          message: "Username phải từ 4-50 ký tự, chỉ gồm chữ, số và dấu gạch dưới.",
        },
        { status: 400 }
      );
    }

    // Kiểm tra password
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Mật khẩu phải từ 8-128 ký tự.",
        },
        { status: 400 }
      );
    }

    // Kiểm tra username đã tồn tại
    const existingUser = await authQuery(
      "SELECT id FROM users WHERE LOWER(username) = LOWER($1)",
      [username]
    );

    if (existingUser.rowCount > 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Username đã được sử dụng.",
        },
        { status: 409 }
      );
    }

    // Băm mật khẩu bằng Argon2id
   

    // Tạo tài khoản
    const result = await authQuery(
  `INSERT INTO users (username, password)
   VALUES ($1, $2)
   RETURNING id, username, created_at`,
  [username, password]
);

    const user = result.rows[0];

    return NextResponse.json(
      {
        success: true,
        message: "Đăng ký tài khoản thành công.",
        user: {
          id: user.id,
          username: user.username,
          created_at: user.created_at,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);

    // Xử lý trường hợp hai yêu cầu đăng ký trùng username
    if (error.code === "23505") {
      return NextResponse.json(
        {
          success: false,
          message: "Username đã được sử dụng.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: "Đã xảy ra lỗi khi đăng ký tài khoản.",
      },
      { status: 500 }
    );
  }
}
