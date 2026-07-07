import { getUser } from "@/lib/auth";
import { NextResponse } from "next/server";
import pool from "@/lib/db";

/* =========================
   BOOK TRAVEL
========================= */
export async function POST(req, { params }) {
  try {
    const user = await getUser(req);

    /* ONLY USER CAN BOOK */
    if (!user || user.role !== "user") {
      return NextResponse.json(
        {
          success: false,
          message: "Only users can book trips",
        },
        { status: 401 }
      );
    }

    const { id } = await params;
    const { seats } = await req.json();

    /* GET TRAVEL */
    const travel = await pool.query(
      `
      SELECT *
      FROM travels
      WHERE id = $1
      AND is_deleted = FALSE
      `,
      [id]
    );

    if (travel.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Travel not found",
        },
        { status: 404 }
      );
    }

    const trip = travel.rows[0];

    /* CHECK IF CLOSED */
    if (
      trip.is_closed ||
      trip.is_completed ||
      !trip.is_active
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Booking is closed",
        },
        { status: 400 }
      );
    }

    /* CHECK DATE */
    if (new Date(trip.end_date) < new Date()) {
      return NextResponse.json(
        {
          success: false,
          message: "This trip has expired",
        },
        { status: 400 }
      );
    }

    /* CHECK AVAILABLE */
    if (trip.available_seats < seats) {
      return NextResponse.json(
        {
          success: false,
          message: "Not enough seats available",
        },
        { status: 400 }
      );
    }

    /* CREATE BOOKING */
    const result = await pool.query(
      `
      INSERT INTO bookings
      (
        user_id,
        travel_id,
        seats,
        status
      )
      VALUES ($1,$2,$3,'pending')
      RETURNING *
      `,
      [user.id, id, seats]
    );

    /* UPDATE SEATS */
    await pool.query(
      `
      UPDATE travels
      SET available_seats = available_seats - $1
      WHERE id = $2
      `,
      [seats, id]
    );

    /* AUTO COMPLETE IF FULL */
    await pool.query(
      `
      UPDATE travels
      SET is_completed = TRUE
      WHERE id = $1
      AND available_seats <= 0
      `,
      [id]
    );

    return NextResponse.json({
      success: true,
      message: "Booking created successfully",
      booking: result.rows[0],
    });

  } catch (error) {
    console.log("BOOKING ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Server Error",
      },
      { status: 500 }
    );
  }
}