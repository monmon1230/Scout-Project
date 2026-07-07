
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import pool from "@/lib/db";
import { cookies } from "next/headers";

/* =========================
   AUTH HELPERS
========================= */

async function getAuthUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

async function getTaskById(id) {
  const result = await pool.query(
    "SELECT * FROM tasks WHERE id = $1",
    [id]
  );

  return result.rows[0];
}

function canAccessTask(user, task) {
  if (user.role === "owner") return true;

  if (user.role === "admin") {
    return task.owner_id === user.id;
  }

  return false;
}

/* =========================
   GET SINGLE TASK
========================= */
export async function GET(req, { params }) {
  try {
    const { id } = await params;

    const user = await getAuthUser();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const task = await getTaskById(id);

    if (!task) {
      return NextResponse.json(
        { message: "Task not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      task,
    });

  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}

/* =========================
   DELETE TASK
========================= */
export async function DELETE(req, { params }) {
  try {
    const { id } = await params;

    const user = await getAuthUser();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const task = await getTaskById(id);

    if (!task) {
      return NextResponse.json(
        { message: "Task not found" },
        { status: 404 }
      );
    }

    if (!canAccessTask(user, task)) {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const result = await pool.query(
      "DELETE FROM tasks WHERE id = $1 RETURNING *",
      [id]
    );

    return NextResponse.json({
      message: "Task deleted successfully",
      deletedTask: result.rows[0],
    });

  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}

/* =========================
   UPDATE TASK / ASSIGN USER
========================= */
export async function PUT(req, { params }) {
  try {
    const { id } = await params;

    const user = await getAuthUser();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const task = await getTaskById(id);

    if (!task) {
      return NextResponse.json(
        { message: "Task not found" },
        { status: 404 }
      );
    }

    if (!canAccessTask(user, task)) {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { userId, title, description } = body;

    /* Assign User */
    if (userId) {
      await pool.query(
        `
        INSERT INTO task_user_status
        (task_id, user_id, is_viewed, is_completed)
        VALUES ($1, $2, FALSE, FALSE)
        ON CONFLICT (task_id, user_id) DO NOTHING
        `,
        [id, userId]
      );

      return NextResponse.json({
        message: "User assigned successfully",
      });
    }

    /* Update Task */
    if (title || description) {
      const result = await pool.query(
        `
        UPDATE tasks
        SET title = $1,
            description = $2
        WHERE id = $3
        RETURNING *
        `,
        [
          title ?? task.title,
          description ?? task.description,
          id,
        ]
      );

      return NextResponse.json({
        message: "Task updated successfully",
        task: result.rows[0],
      });
    }

    return NextResponse.json(
      { message: "Bad request" },
      { status: 400 }
    );

  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}

/* =========================
   COMPLETE TASK
========================= */
export async function PATCH(req, { params }) {
  try {
    const { id } = await params;

    const user = await getAuthUser();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    await pool.query(
      `
      UPDATE task_user_status
      SET is_completed = true,
          completed_at = NOW()
      WHERE task_id = $1
        AND user_id = $2
      `,
      [id, user.id]
    );

    return NextResponse.json({
      message: "Task marked as completed",
    });

  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}
