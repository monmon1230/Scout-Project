
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getUser } from "@/lib/auth";
export async function POST(req, { params }) {
  const { id } = params;

  const user = getUser(req);
 
  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }
 
  if (user.role !== "user") {
    return NextResponse.json(
      { error: "Only regular users can post comments" },
      { status: 403 }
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



export async function GET(req, { params }) {
  try {
    const { id } = await params;

    const result = await pool.query(
      `SELECT
         comments.*,
         users.name AS author_name,
         products.user_id AS product_owner_id
       FROM comments
       JOIN users ON users.id = comments.user_id
       JOIN products ON products.id = comments.product_id
       WHERE comments.product_id = $1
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