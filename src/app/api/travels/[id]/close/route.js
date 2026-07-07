import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function PUT(req, { params }) {
  try {
    const user = await getUser(req);
    const { id } = await params;

    const travel = await pool.query(
      `SELECT * FROM travels WHERE id = $1`,
      [id]
    );

    const trip = travel.rows[0];

    const allowed =
      user.role === "owner" ||
      (user.role === "admin" &&
        Number(trip.user_id) === Number(user.id));

    if (!allowed) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 403 }
      );
    }

    const result = await pool.query(
      `
      UPDATE travels
      SET is_closed = TRUE,
          is_completed = TRUE
      WHERE id = $1
      RETURNING *
      `,
      [id]
    );

    return NextResponse.json({
      success: true,
      travel: result.rows[0],
    });
  } catch (error) {
    console.log(error);
  }
}