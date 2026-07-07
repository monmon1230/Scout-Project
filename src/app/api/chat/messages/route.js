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
    if (!user) {
      return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const peerId = searchParams.get("userId");
    const groupId = searchParams.get("groupId");

    // 1. Fetch direct messages between peerId and current user
    if (peerId) {
      const messagesRes = await pool.query(
        `SELECT m.*, u.name AS sender_name, u.profile_image AS sender_image
         FROM messages m
         JOIN users u ON m.sender_id = u.id
         WHERE (m.sender_id = $1 AND m.receiver_id = $2) 
            OR (m.sender_id = $2 AND m.receiver_id = $1)
         ORDER BY m.created_at ASC`,
        [user.id, peerId]
      );

      // Auto mark peer messages as seen upon loading the conversation
      await pool.query(
        `UPDATE messages SET is_seen = TRUE 
         WHERE receiver_id = $1 AND sender_id = $2 AND is_seen = FALSE`,
        [user.id, peerId]
      );

      return NextResponse.json({ messages: messagesRes.rows });
    }

    // 2. Fetch group messages
    if (groupId) {
      // Validate membership first
      const memberCheck = await pool.query(
        "SELECT id FROM group_members WHERE group_id = $1 AND user_id = $2",
        [groupId, user.id]
      );

      if (memberCheck.rows.length === 0) {
        return NextResponse.json({ message: "Not a member of this group" }, { status: 403 });
      }

      const messagesRes = await pool.query(
        `SELECT m.*, u.name AS sender_name, u.profile_image AS sender_image
         FROM messages m
         JOIN users u ON m.sender_id = u.id
         WHERE m.group_id = $1
         ORDER BY m.created_at ASC`,
        [groupId]
      );

      return NextResponse.json({ messages: messagesRes.rows });
    }

    return NextResponse.json({ message: "Peers or Group ID must be specified" }, { status: 400 });
  } catch (err) {
    console.error("GET /api/chat/messages error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}
