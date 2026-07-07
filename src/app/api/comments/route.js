import pool from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(req, { params }) {
  try {
    const { id } = params;

    const result = await pool.query(
      `
      SELECT 
        c.id,
        c.comment,
        c.created_at,
        c.parent_id,
        u.name
      FROM comments c
      JOIN users u ON u.id = c.user_id
      WHERE c.product_id = $1
      ORDER BY c.created_at ASC
      `,
      [id]
    );

    const rows = result.rows;

    // ===== build tree =====
    const map = {};
    const roots = [];

    rows.forEach((c) => {
      c.replies = [];
      map[c.id] = c;
    });

    rows.forEach((c) => {
      if (c.parent_id) {
        map[c.parent_id]?.replies.push(c);
      } else {
        roots.push(c);
      }
    });

    return NextResponse.json(roots);
  } catch (err) {
    console.log(err);
    return NextResponse.json({ message: "Error" }, { status: 500 });
  }
}