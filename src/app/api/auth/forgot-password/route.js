import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { sendForgotPasswordEmail } from "@/lib/sendEmail";
import crypto from "crypto";

export async function POST(req) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ message: "Email is required" }, { status: 400 });
    }

    // Check if user exists
    const userRes = await pool.query("SELECT id, status FROM users WHERE email = $1", [email.toLowerCase().trim()]);
    if (userRes.rows.length === 0) {
      // Return 200 for security reasons so attackers can't enumerate emails
      return NextResponse.json({ message: "If that email is registered, we have sent a reset link." });
    }

    const user = userRes.rows[0];
    if (user.status === "suspended") {
      return NextResponse.json({ message: "This account has been suspended." }, { status: 403 });
    }

    // Generate reset token
    const token = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Save to database
    await pool.query(
      "UPDATE users SET reset_token = $1, reset_token_expires = $2 WHERE email = $3",
      [token, expires, email.toLowerCase().trim()]
    );

    // Send email
    await sendForgotPasswordEmail(email.toLowerCase().trim(), token);

    return NextResponse.json({ message: "Reset link sent successfully. Please check your inbox." });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
