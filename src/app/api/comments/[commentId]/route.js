import pool from "@/lib/db";
import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";

export async function DELETE(req, context) {
 const { commentId } = await context.params;

  if (!commentId) {
    return NextResponse.json(
      { message: "Missing commentId" },
      { status: 400 }
    );
  }

  try {
    const user = getUser(req);
    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const commentResult = await pool.query(
      `SELECT * FROM comments WHERE id = $1`,
      [commentId]
    );

    if (commentResult.rows.length === 0) {
      return NextResponse.json(
        { message: "Comment not found" },
        { status: 404 }
      );
    }

    const comment = commentResult.rows[0];

    const productResult = await pool.query(
      `SELECT user_id FROM products WHERE id = $1`,
      [comment.product_id]
    );

    const productOwnerId = productResult.rows[0]?.user_id;

    const isOwner = user.role === "owner";
    const isAdminOwner = user.role === "admin" && productOwnerId === user.id;
    const isCommentAuthor = comment.user_id === user.id;

    if (!isOwner && !isAdminOwner && !isCommentAuthor) {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    await pool.query(
      `DELETE FROM comments WHERE id = $1 OR parent_id = $1`,
      [commentId]
    );

    return NextResponse.json({
      success: true,
    });
  } catch (err) {
    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}


export async function GET(req, { params }) {
  const { id } = params;

  const commentResult = await pool.query(
    `SELECT * FROM comments WHERE id = $1`,
    [id]
  );

  if (commentResult.rows.length === 0) {
    return NextResponse.json(
      { message: "Comment not found" },
      { status: 404 }
    );
  }

  const comment = commentResult.rows[0];
  const repliesResult = await pool.query(
    `SELECT * FROM comments WHERE parent_id = $1 ORDER BY id ASC`,
    [id]
  );

  return NextResponse.json({
    ...comment,
    replies: repliesResult.rows,
  });
}