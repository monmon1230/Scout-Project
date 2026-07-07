import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function POST(req, { params }) {
  try {
    const user = await getUser(req);
    const { id } = await params;
    const body = await req.json();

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

    if (trip.available_seats < body.seats) {
      return NextResponse.json(
        { success: false, message: "Not enough seats" },
        { status: 400 }
      );
    }

    const booking = await pool.query(
      `
      INSERT INTO bookings
      (user_id, travel_id, seats, status)
      VALUES ($1,$2,$3,'confirmed')
      RETURNING *
      `,
      [body.user_id, id, body.seats]
    );

    await pool.query(
      `
      UPDATE travels
      SET available_seats = available_seats - $1
      WHERE id = $2
      `,
      [body.seats, id]
    );

    return NextResponse.json({
      success: true,
      booking: booking.rows[0],
    });
  } catch (error) {
    console.log(error);
  }
}