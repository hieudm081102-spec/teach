
import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { authQuery } from "@/lib/auth-db";

export async function POST(request) {
  try {
    const token = request.cookies.get("daycon_session")?.value;

    if (token) {
      const tokenHash = createHash("sha256")
        .update(token)
        .digest("hex");

      await authQuery(
        "DELETE FROM sessions WHERE token_hash = $1",
        [tokenHash]
      );
    }

    const response = NextResponse.json({
      success: true,
      message: "Đã đăng xuất.",
    });

    response.cookies.set("daycon_session", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: new Date(0),
    });

    return response;
  } catch (error) {
    console.error("Logout error:", error);

    return NextResponse.json(
      { success: false, message: "Không thể đăng xuất." },
      { status: 500 }
    );
  }
}
