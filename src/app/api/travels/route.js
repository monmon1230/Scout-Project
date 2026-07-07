import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getUser } from "@/lib/auth";

/* =========================
   GET ALL TRAVELS
========================= */
export async function GET(req) {
  try {
    const user = await getUser(req);
    const role = user?.role?.toLowerCase() || "guest";

    let query = `
      SELECT
        t.id,
        t.title,
        t.description,
        t.destination,
        t.price,
        t.seats,
        t.total_seats,
        t.available_seats,
        t.start_date,
        t.end_date,
        t.images,
        t.user_id,
        t.is_active,
        t.is_deleted,
        t.is_completed,
        u.name AS creator_name
      FROM travels t
      LEFT JOIN users u
      ON t.user_id = u.id
      WHERE t.is_deleted = FALSE
      AND t.end_date >= CURRENT_DATE
    `;

    let values = [];

    if (role === "admin") {
      query += ` AND t.user_id = $1`;
      values.push(user.id);
    } else if (role === "user" || role === "guest") {
      query += `
        AND t.is_active = TRUE
        AND t.is_completed = FALSE
        AND t.available_seats > 0
        AND t.end_date >= CURRENT_DATE
      `;
    }

    query += ` ORDER BY t.start_date ASC`;

    const result = await pool.query(query, values);

    return NextResponse.json({
      success: true,
      count: result.rows.length,
      travels: result.rows,
      role,
      userId: user?.id || null,
    });
  } catch (error) {
    console.log("GET TRAVELS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Server Error",
      },
      { status: 500 }
    );
  }
}

/* =========================
   CREATE TRAVEL
========================= */
export async function POST(req) {
  try {
    const user = await getUser(req);

    if (!user || !["owner", "admin"].includes(user.role?.toLowerCase())) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        { status: 403 }
      );
    }

    const body = await req.json();

    const {
      title,
      description,
      destination,
      price,
      total_seats,
      start_date,
      end_date,
      images,
    } = body;

    if (
      !title ||
      !description ||
      !destination ||
      price == null ||
      total_seats == null ||
      !Array.isArray(images) ||
      images.length === 0 ||
      !start_date ||
      !end_date
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "All required fields must be provided",
        },
        { status: 400 }
      );
    }

    if (
      typeof title !== "string" ||
      typeof description !== "string" ||
      typeof destination !== "string" ||
      typeof price !== "number" ||
      typeof total_seats !== "number"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid data types",
        },
        { status: 400 }
      );
    }

    if (price <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Price must be greater than 0",
        },
        { status: 400 }
      );
    }

    if (total_seats <= 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Total seats must be greater than 0",
        },
        { status: 400 }
      );
    }

    const start = new Date(start_date);
    const end = new Date(end_date);

    if (isNaN(start) || isNaN(end)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid date format",
        },
        { status: 400 }
      );
    }

    if (start >= end) {
      return NextResponse.json(
        {
          success: false,
          message: "End date must be after start date",
        },
        { status: 400 }
      );
    }

    const exists = await pool.query(
      `
      SELECT id
      FROM travels
      WHERE title = $1
      AND is_deleted = FALSE
      `,
      [title.trim()]
    );

    if (exists.rows.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Travel already exists",
        },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `
      INSERT INTO travels (
        title,
        description,
        destination,
        price,
        seats,
        total_seats,
        available_seats,
        start_date,
        end_date,
        images,
        user_id,
        is_active,
        is_completed
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13
      )
      RETURNING *
      `,
      [
        title.trim(),
        description.trim(),
        destination.trim(),
        price,
        total_seats,
        total_seats,
        total_seats,
        start_date,
        end_date,
        images,
        user.id,
        true,
        false,
      ]
    );

    return NextResponse.json({
      success: true,
      message: "Travel created successfully",
      travel: result.rows[0],
    });
  } catch (error) {
    console.log("CREATE TRAVEL ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Server Error",
      },
      { status: 500 }
    );
  }
}

