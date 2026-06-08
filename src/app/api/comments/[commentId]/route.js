import pool from "@/lib/db";
import { NextResponse } from "next/server";

export async function DELETE(req, { params }) {
  try {
    const { commentId } = await params;

    if (!commentId) {
      return NextResponse.json(
        { error: "Missing commentId" },
        { status: 400 }
      );
    }

    await pool.query(
      `DELETE FROM comments WHERE id = $1`,
      [commentId]
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.log("DELETE ERROR:", err);

    return NextResponse.json(
      { error: "Server error" },
      { status: 500 }
    );
  }
}