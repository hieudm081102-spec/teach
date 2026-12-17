
import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { authQuery } from "@/lib/auth-db";

export async function GET(request) {
  try {
    const token = request.cookies.get("daycon_session")?.value;

    if (!token) {
      return NextResponse.json({ loggedIn: false });
    }

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const result = await authQuery(
      `SELECT u.id, u.username
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1
       AND s.expires_at > NOW()
       LIMIT 1`,
      [tokenHash]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ loggedIn: false });
    }

    return NextResponse.json({
      loggedIn: true,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Auth check error:", error);

    return NextResponse.json(
      { loggedIn: false },
      { status: 500 }
    );
  }
}
