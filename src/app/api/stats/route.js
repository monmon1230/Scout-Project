import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import pool from "@/lib/db";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    let decoded;

    try {
      decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "secret"
      );
    } catch {
      return NextResponse.json(
        { error: "Invalid Token" },
        { status: 401 }
      );
    }

    // Get full user
    const userResult = await pool.query(
      `
      SELECT id, role
      FROM users
      WHERE email = $1
      LIMIT 1
      `,
      [decoded.email]
    );

    const user = userResult.rows[0];

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    let statsResult;

    // OWNER
    if (user.role.toLowerCase() === "owner") {
      statsResult = await pool.query(`
        SELECT
          COUNT(*) AS total,
          COUNT(CASE WHEN is_completed = TRUE THEN 1 END) AS solved,
          COUNT(CASE WHEN is_completed = FALSE THEN 1 END) AS unsolved
        FROM task_user_status
      `);
    }

    // ADMIN
    else if (user.role.toLowerCase() === "admin") {
      statsResult = await pool.query(
        `
        SELECT
          COUNT(DISTINCT t.id) AS total,
          COUNT(CASE WHEN tus.is_completed = TRUE THEN 1 END) AS solved,
          COUNT(CASE WHEN tus.is_completed = FALSE THEN 1 END) AS unsolved
        FROM tasks t
        LEFT JOIN task_user_status tus
          ON t.id = tus.task_id
        WHERE t.created_by = $1
        `,
        [user.id]
      );
    }

    // USER
    else {
      statsResult = await pool.query(
        `
        SELECT
          COUNT(*) AS total,
          COUNT(CASE WHEN is_completed = TRUE THEN 1 END) AS solved,
          COUNT(CASE WHEN is_completed = FALSE THEN 1 END) AS unsolved
        FROM task_user_status
        WHERE user_id = $1
        `,
        [user.id]
      );
    }

    const total = Number(statsResult.rows[0].total || 0);
    const solved = Number(statsResult.rows[0].solved || 0);
    const unsolved = Number(statsResult.rows[0].unsolved || 0);

    const activityRate =
      total === 0
        ? 0
        : Math.round((solved / total) * 100);

    return NextResponse.json({
      total,
      solved,
      unsolved,
      activityRate,
      role: user.role,
    });

  } catch (error) {
    console.error("Stats Error:", error);

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}