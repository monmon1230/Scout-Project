import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getUser } from "@/lib/auth";

/* UPDATE STATUS */
export async function PUT(req, { params }) {
  try {
    const user = await getUser(req);
    const { id } = await params;
    const body = await req.json();

    const booking = await pool.query(
      `SELECT * FROM bookings WHERE id = $1`,
      [id]
    );

    const travel = await pool.query(
      `SELECT * FROM travels WHERE id = $1`,
      [booking.rows[0].travel_id]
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
      UPDATE bookings
      SET status = $1
      WHERE id = $2
      RETURNING *
      `,
      [body.status, id]
    );

    return NextResponse.json({
      success: true,
      booking: result.rows[0],
    });
  } catch (error) {
    console.log(error);
  }
}

/* DELETE BOOKING */
export async function DELETE(req, { params }) {
  try {
    const user = await getUser(req);
    const { id } = await params;

    const booking = await pool.query(
      `SELECT * FROM bookings WHERE id = $1`,
      [id]
    );

    const travel = await pool.query(
      `SELECT * FROM travels WHERE id = $1`,
      [booking.rows[0].travel_id]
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

    await pool.query(
      `DELETE FROM bookings WHERE id = $1`,
      [id]
    );

    await pool.query(
      `
      UPDATE travels
      SET available_seats = available_seats + $1
      WHERE id = $2
      `,
      [booking.rows[0].seats, trip.id]
    );

    return NextResponse.json({
      success: true,
      message: "Booking cancelled",
    });
  } catch (error) {
    console.log(error);
  }
}


