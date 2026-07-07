import pool from "@/lib/db";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

function getUser(req) {
  const token = req.cookies.get("token")?.value;
  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_SECRET || "secret");
  } catch (err) {
    return null;
  }
}

export async function GET(req) {
  try {
    const user = getUser(req);
    if (!user) {
      return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
    }

    if (user.role !== "owner") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const result = await pool.query(
      "SELECT id, name, email, role, status, profile_image, created_at FROM users ORDER BY name"
    );

    return NextResponse.json({ users: result.rows });
  } catch (err) {
    console.error("GET /api/users error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const user = getUser(req);
    if (!user) return NextResponse.json({ message: "Not authenticated" }, { status: 401 });

    // Only owner can change roles or status
    if (user.role !== "owner") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { id, role, status } = body;

    if (!id) {
      return NextResponse.json({ message: "User ID is required" }, { status: 400 });
    }

    // Dynamic field updates
    let fields = [];
    let values = [];
    let counter = 1;

    if (role) {
      const allowedRoles = ["user", "admin", "owner"];
      if (!allowedRoles.includes(role)) {
        return NextResponse.json({ message: "Invalid role" }, { status: 400 });
      }
      fields.push(`role = $${counter}`);
      values.push(role);
      counter++;
    }

    if (status) {
      const allowedStatus = ["active", "suspended"];
      if (!allowedStatus.includes(status)) {
        return NextResponse.json({ message: "Invalid status" }, { status: 400 });
      }
      fields.push(`status = $${counter}`);
      values.push(status);
      counter++;
    }

    if (fields.length === 0) {
      return NextResponse.json({ message: "No fields to update" }, { status: 400 });
    }

    values.push(id);
    const query = `UPDATE users SET ${fields.join(", ")} WHERE id = $${counter} RETURNING *`;
    const result = await pool.query(query, values);

    if (result.rowCount === 0) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "User updated successfully", user: result.rows[0] });
  } catch (err) {
    console.error("PUT /api/users error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const user = getUser(req);
    if (!user) return NextResponse.json({ message: "Not authenticated" }, { status: 401 });

    // Only owner can delete users
    if (user.role !== "owner") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ message: "User ID is required" }, { status: 400 });
    }

    // Do not allow owner to delete themselves
    if (Number(id) === user.id) {
      return NextResponse.json({ message: "Cannot delete your own account" }, { status: 400 });
    }

    const result = await pool.query("DELETE FROM users WHERE id = $1 RETURNING *", [id]);

    if (result.rowCount === 0) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "User account deleted successfully" });
  } catch (err) {
    console.error("DELETE /api/users error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}
