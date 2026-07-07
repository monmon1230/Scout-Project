import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function GET(req, { params }) {
  try {
    const user = await getUser(req);
    const { id } = await params;

    const travel = await pool.query(
      `SELECT * FROM travels WHERE id = $1`,
      [id]
    );

    if (travel.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Travel not found" },
        { status: 404 }
      );
    }

    const trip = travel.rows[0];

    const canAccess =
      user.role === "owner" ||
      (user.role === "admin" &&
        Number(trip.user_id) === Number(user.id));

    if (!canAccess) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 403 }
      );
    }

    const result = await pool.query(
      `
      SELECT
        b.*,
        u.name,
        u.email
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      WHERE b.travel_id = $1
      `,
      [id]
    );

    return NextResponse.json({
      success: true,
      bookings: result.rows,
    });
  } catch (error) {
    console.log(error);

    return NextResponse.json(
      { success: false, message: "Server Error" },
      { status: 500 }
    );
  }
}