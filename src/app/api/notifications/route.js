import pool from "@/lib/db";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

function getUser(req) {
  const token = req.cookies.get("token")?.value;
  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_SECRET || "secret");
  } catch (err) {
    return null;
  }
}

export async function GET(req) {
  try {
    const user = getUser(req);
    if (!user) return NextResponse.json({ message: "Not authenticated" }, { status: 401 });

    const result = await pool.query(
      `SELECT * FROM notifications 
       WHERE user_id = $1 
       ORDER BY created_at DESC LIMIT 50`,
      [user.id]
    );

    return NextResponse.json({ success: true, notifications: result.rows });
  } catch (err) {
    console.error("GET /api/notifications error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const user = getUser(req);
    if (!user) return NextResponse.json({ message: "Not authenticated" }, { status: 401 });

    const { id, markAll } = await req.json();

    if (markAll) {
      await pool.query(
        "UPDATE notifications SET is_read = TRUE WHERE user_id = $1",
        [user.id]
      );
      return NextResponse.json({ success: true, message: "All notifications marked as read" });
    }

    if (!id) return NextResponse.json({ message: "Notification ID is required" }, { status: 400 });

    const result = await pool.query(
      `UPDATE notifications SET is_read = TRUE 
       WHERE id = $1 AND user_id = $2 RETURNING *`,
      [id, user.id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ message: "Notification not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Notification marked as read", notification: result.rows[0] });
  } catch (err) {
    console.error("PUT /api/notifications error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}
