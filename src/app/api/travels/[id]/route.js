import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getUser } from "@/lib/auth";

/* =========================
   GET SINGLE TRAVEL
========================= */
export async function GET(req, { params }) {
  try {
    const { id } = await params;

    const result = await pool.query(
      `
      SELECT
        t.id,
        t.title,
        t.description,
        t.price,
        t.location,
        t.total_seats,
        t.available_seats,
        t.start_date,
        t.end_date,
        t.image,
        t.user_id,
        t.is_active,
        t.is_deleted,
        t.is_completed,
        u.name AS creator_name
      FROM travels t
      LEFT JOIN users u
      ON t.user_id = u.id
      WHERE t.id = $1
      AND t.is_deleted = FALSE
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Travel not found",
        },
        { status: 404 }
      );
    }

    const travel = result.rows[0];

    let images = [];

    if (travel.image) {
      try {
        const parsed = JSON.parse(travel.image);
        images = Array.isArray(parsed) ? parsed : [travel.image];
      } catch {
        images = [travel.image];
      }
    }

    return NextResponse.json({
      success: true,
      travel: {
        id: travel.id,
        title: travel.title,
        description: travel.description,
        destination: travel.location, // mapping
        price: travel.price,
        total_seats: travel.total_seats,
        available_seats: travel.available_seats,
        start_date: travel.start_date,
        end_date: travel.end_date,
        images,
        user_id: travel.user_id,
        creator_name: travel.creator_name,
        is_active: travel.is_active,
        is_deleted: travel.is_deleted,
        is_completed: travel.is_completed,
      },
    });
  } catch (error) {
    console.log("GET SINGLE TRAVEL ERROR:", error);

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
   UPDATE TRAVEL
========================= */
export async function PUT(req, { params }) {
  try {
    const user = await getUser(req);

    if (!user || (user.role !== "owner" && user.role !== "admin")) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        { status: 403 }
      );
    }

    const { id } = await params;

    // استلام JSON بدل formData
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

    let query = `
      UPDATE travels
      SET
        title = $1,
        description = $2,
        price = $3,
        location = $4,
        start_date = $5,
        end_date = $6,
        total_seats = $7,
        image = $8,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $9
    `;

    let values = [
      title,
      description,
      price,
      destination, // mapping → location
      start_date,
      end_date,
      total_seats,
      images?.length ? JSON.stringify(images) : null,
      id,
    ];

    if (user.role === "admin") {
      query += ` AND user_id = $10`;
      values.push(user.id);
    }

    query += ` RETURNING *`;

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Travel not found or not allowed",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      travel: result.rows[0],
    });
  } catch (error) {
    console.log("UPDATE TRAVEL ERROR:", error);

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
   DELETE TRAVEL
========================= */
export async function DELETE(req, { params }) {
  try {
    const user = await getUser(req);

    if (!user || (user.role !== "owner" && user.role !== "admin")) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        { status: 403 }
      );
    }

    const { id } = await params;

    let query = `
      UPDATE travels
      SET
        is_deleted = TRUE,
        deleted_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `;

    let values = [id];

    if (user.role === "admin") {
      query += ` AND user_id = $2`;
      values.push(user.id);
    }

    query += ` RETURNING *`;

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Not allowed or travel not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Travel deleted successfully",
      travel: result.rows[0],
    });
  } catch (error) {
    console.log("DELETE TRAVEL ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Server Error",
      },
      { status: 500 }
    );
  }
}