import pool from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const result = await pool.query(
      "SELECT id, name FROM users ORDER BY name"
    );

    return NextResponse.json({
      users: result.rows,
    });
  } catch (err) {
    console.log(err);

    return NextResponse.json(
      { message: "Server Error" },
      { status: 500 }
    );
  }
}