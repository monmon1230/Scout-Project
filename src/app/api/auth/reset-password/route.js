import { NextResponse } from "next/server";
import pool from "@/lib/db";
import bcrypt from "bcryptjs";

export async function POST(req) {
  try {
    const { token, password } = await req.json();

    if (!token || !password) {
      return NextResponse.json({ message: "Token and password are required" }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ message: "Password must be at least 6 characters" }, { status: 400 });
    }

    // Find user with token and not expired
    const userRes = await pool.query(
      "SELECT id FROM users WHERE reset_token = $1 AND reset_token_expires > CURRENT_TIMESTAMP",
      [token]
    );

    if (userRes.rows.length === 0) {
      return NextResponse.json({ message: "Invalid or expired reset token" }, { status: 400 });
    }

    const userId = userRes.rows[0].id;

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update user password and clear token fields
    await pool.query(
      "UPDATE users SET password = $1, reset_token = NULL, reset_token_expires = NULL WHERE id = $2",
      [hashedPassword, userId]
    );

    return NextResponse.json({ message: "Password reset successfully. You can now login." });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
