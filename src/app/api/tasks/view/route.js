import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function PATCH(req, { params }) {
  try {
    // 1. AUTH USER (FIXED)
    const user = await getUser();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    // 2. GET TASK ID
    const { id: taskId } =await params;

    if (!taskId) {
      return NextResponse.json(
        { message: "Task ID missing" },
        { status: 400 }
      );
    }

    const userId = user.id;

    // 3. UPSERT VIEW STATUS
    await pool.query(
      `
      INSERT INTO task_user_status (user_id, task_id, is_viewed, viewed_at)
      VALUES ($1, $2, true, NOW())
      ON CONFLICT (user_id, task_id)
      DO UPDATE SET
        is_viewed = true,
        viewed_at = NOW()
      `,
      [userId, taskId]
    );

    return NextResponse.json({ message: "Viewed" }, { status: 200 });

  } catch (error) {
    console.log("VIEW ERROR:", error);

    return NextResponse.json(
      { message: "Server Error" },
      { status: 500 }
    );
  }
}