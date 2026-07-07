import pool from "@/lib/db";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

function getUser(req) {
  const token = req.cookies.get("token")?.value;
  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_SECRET || "secret");
  } catch {
    return null;
  }
}

export async function POST(req) {
  try {
    const user = getUser(req);
    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // ✅ جيب الـ name من الـ Database
    const userResult = await pool.query(
      `SELECT name FROM users WHERE id = $1`,
      [user.id]
    );

    const userName = userResult.rows[0]?.name || "User";

    const body = await req.json();
    const { commentId, reply } = body;

    // get parent comment to know product_id
    const parent = await pool.query(
      `SELECT product_id FROM comments WHERE id=$1`,
      [commentId]
    );

    if (!parent.rows.length) {
      return NextResponse.json({ message: "Comment not found" }, { status: 404 });
    }

    const productId = parent.rows[0].product_id;

    const result = await pool.query(
      `
      INSERT INTO comments (product_id, user_id, comment, parent_id)
      VALUES ($1,$2,$3,$4)
      RETURNING *
      `,
      [productId, user.id, reply, commentId]
    );

    // ✅ رجّع الـ name من الـ DB
    return NextResponse.json({
      id: result.rows[0].id,
      name: userName,                    // ← ✅ هنا الـ name الحقيقي
      reply: result.rows[0].comment,      // ← غيّر comment → reply
      created_at: result.rows[0].created_at,
      parent_id: commentId,
    });

  } catch (err) {
    console.log(err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}