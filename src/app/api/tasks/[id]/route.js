import {NextResponse} from "next/server";
import jwt from "jsonwebtoken";
import pool from "@/lib/db";
import { cookies } from "next/headers";


export async function DELETE(req, { params }) {
  try {
    const { id } = await params;

    // ✅ FIX HERE
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "owner" && decoded.role !== "admin") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    await pool.query("DELETE FROM tasks WHERE id = $1", [id]);

    return NextResponse.json({
      message: "Task deleted successfully",
    });

  } catch (error) {
    console.log(error);

    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}

export async function PUT(req, { params }) {
  try {
    const { id } = await params;

    // ✅ FIX HERE
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin" && decoded.role !== "owner") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const { title, description } = await req.json();

    const result = await pool.query(
      `UPDATE tasks
       SET title = $1, description = $2
       WHERE id = $3
       RETURNING *`,
      [title, description, id]
    );

    return NextResponse.json({
      message: "Task updated successfully",
      task: result.rows[0],
    });

  } catch (error) {
    console.log(error);

    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}