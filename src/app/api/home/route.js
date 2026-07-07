
import jwt from "jsonwebtoken";
import pool from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");


  const token = req.headers.get("Authorization")?.replace("Bearer ", "");

  if (!token) {
    return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return NextResponse.json({ message: "Invalid token" }, { status: 401 });
  }

  const userId = decoded.id;
  const userRole = decoded.role; // أو هنجيبه من DB لو عايز أمان أعلى

  // =========================
  // 1. GET CURRENT USER (me)
  // =========================
  if (type === "me") {
    const result = await pool.query(
      "SELECT id, name, email, role, profile_image FROM users WHERE id = $1",
      [userId]
    );

    return NextResponse.json(result.rows[0]);
  }

  // =========================
  // 2. GET PRODUCTS
  // =========================
  if (type === "products") {
    const result = await pool.query(
      "SELECT * FROM products ORDER BY created_at DESC"
    );

    return NextResponse.json(result.rows);
  }

  // =========================
  // 3. GET USERS (ADMIN ONLY)
  // =========================
  if (type === "users") {
    if (userRole !== "admin" && userRole !== "owner") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const result = await pool.query(
      "SELECT id, name, email, role, created_at FROM users"
    );

    return NextResponse.json(result.rows);
  }

  // =========================
  // DEFAULT
  // =========================
  return NextResponse.json({ message: "Invalid type" }, { status: 400 });
}