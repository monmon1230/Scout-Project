
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getUser } from "@/lib/auth";
export async function POST(req, { params }) {
  const { id } = await params;

  const user = getUser(req);

  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { comment } = await req.json();

  await pool.query(
    `
    INSERT INTO comments (product_id, user_id, comment)
    VALUES ($1, $2, $3)
    `,
    [id, user.id, comment]
  );

  return NextResponse.json({ message: "OK" });
}



export async function DELETE(req, { params }) {
  try {
    const { commentId } = await params;

    await pool.query(
      `DELETE FROM comments WHERE id = $1`,
      [commentId]
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: "Server error" },
      { status: 500 }
    );
  }
}


export async function GET(req, { params }) {
  try {
    const { id } = await params; // ✅ الحل

    const result = await pool.query(
      `SELECT comments.*, users.name
       FROM comments
       JOIN users ON users.id = comments.user_id
       WHERE product_id = $1
       ORDER BY comments.id DESC`,
      [id]
    );

    return NextResponse.json(result.rows);
  } catch (err) {
    return NextResponse.json(
      { error: "Server error" },
      { status: 500 }
    );
  }
}