
import { getUser } from "@/lib/auth";
import pool from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(req) {
  try {
    const user = await getUser(req);

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const role = user.role?.toLowerCase();

    let query = "";
    let values = [];

    // OWNER يشوف كل المكتمل
    if (role === "owner") {
      query = `
        SELECT
          t.id,
          tus.task_id,
          tus.user_id,
          tus.is_completed,
          tus.completed_at,
          t.title,
          t.description,
          t.created_by
        FROM task_user_status tus
        LEFT JOIN tasks t ON t.id = tus.task_id
        WHERE tus.is_completed = true
        ORDER BY tus.completed_at DESC
      `;
    }

    // ADMIN يشوف التاسكات اللي هو أنشأها
    else if (role === "admin") {
      query = `
        SELECT
          t.id,
          tus.task_id,
          tus.user_id,
          tus.is_completed,
          tus.completed_at,
          t.title,
          t.description,
          t.created_by
        FROM task_user_status tus
        LEFT JOIN tasks t ON t.id = tus.task_id
        WHERE tus.is_completed = true
          AND t.created_by = $1
        ORDER BY tus.completed_at DESC
      `;
      values = [user.id];
    }

    // USER يشوف المكتمل الخاص به
    else {
      query = `
        SELECT
          t.id,
          tus.task_id,
          tus.user_id,
          tus.is_completed,
          tus.completed_at,
          t.title,
          t.description,
          t.created_by
        FROM task_user_status tus
        LEFT JOIN tasks t ON t.id = tus.task_id
        WHERE tus.is_completed = true
          AND tus.user_id = $1
        ORDER BY tus.completed_at DESC
      `;
      values = [user.id];
    }

    const result = await pool.query(query, values);

    return NextResponse.json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });

  } catch (error) {
    console.log(error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal Server Error",
      },
      { status: 500 }
    );
  }
}

