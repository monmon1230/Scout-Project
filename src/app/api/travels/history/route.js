import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getUser } from "@/lib/auth";

/* =========================
   GET TRAVELS HISTORY
========================= */
export async function GET(req) {
  try {
    const user = await getUser(req);

    /* =========================
       CHECK AUTH
    ========================= */
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        { status: 401 }
      );
    }

    let result;

    /* =========================
       OWNER
       يشوف كل الـ history
    ========================= */
    if (user.role === "owner") {
      result = await pool.query(`
        SELECT
          id,
          name,
          description,
          price,
          total_seats,
          available_seats,
          start_date,
          end_date,
          user_id
        FROM travelis
        WHERE
          is_deleted = FALSE
          AND (
            end_date < CURRENT_DATE
            OR available_seats = 0
          )
        ORDER BY end_date DESC
      `);
    }

    /* =========================
       ADMIN
       يشوف الـ history الخاص برحلاته
    ========================= */
    else if (user.role === "admin") {
      result = await pool.query(
        `
        SELECT
          id,
          name,
          description,
          price,
          total_seats,
          available_seats,
          start_date,
          end_date,
          user_id
        FROM travelis
        WHERE
          user_id = $1
          AND is_deleted = FALSE
          AND (
            end_date < CURRENT_DATE
            OR available_seats = 0
          )
        ORDER BY end_date DESC
        `,
        [user.id]
      );
    }

    /* =========================
       USER
       يشوف فقط الرحلات المنتهية اللي حجزها
    ========================= */
    else {
      result = await pool.query(
        `
        SELECT DISTINCT
          t.id,
          t.name,
          t.description,
          t.price,
          t.total_seats,
          t.available_seats,
          t.start_date,
          t.end_date

        FROM bookings b
        JOIN travelis t
          ON b.travel_id = t.id

        WHERE b.user_id = $1
        AND (
          t.end_date < CURRENT_DATE
          OR t.available_seats = 0
        )
        ORDER BY t.end_date DESC
        `,
        [user.id]
      );
    }

    return NextResponse.json({
      success: true,
      count: result.rows.length,
      history: result.rows,
    });

  } catch (error) {
    console.log(
      "GET TRAVEL HISTORY ERROR:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Server Error",
        error: error.message,
      },
      { status: 500 }
    );
  }
}