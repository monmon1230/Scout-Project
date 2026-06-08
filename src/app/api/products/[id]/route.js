import pool from "@/lib/db";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

/* =========================
   AUTH
========================= */
function getUser(req) {
  const token = req.cookies.get("token")?.value;
  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

/* =========================
   GET PRODUCT
========================= */
export async function GET(req, context) {
  const { id } = await context.params;

  const result = await pool.query(
    "SELECT * FROM products WHERE id = $1",
    [id]
  );

  if (result.rowCount === 0) {
    return NextResponse.json(
      { message: "Product not found" },
      { status: 404 }
    );
  }

  return NextResponse.json(result.rows[0]);
}

/* =========================
   DELETE PRODUCT
========================= */
export async function DELETE(req, context) {
  const { id } = await context.params;

  const user = getUser(req);

  if (!user) {
    return NextResponse.json(
      { message: "Unauthorized" },
      { status: 401 }
    );
  }

  const product = await pool.query(
    "SELECT user_id FROM products WHERE id = $1",
    [id]
  );

  if (product.rowCount === 0) {
    return NextResponse.json(
      { message: "Product not found" },
      { status: 404 }
    );
  }

  if (Number(product.rows[0].user_id) !== Number(user.id)) {
    return NextResponse.json(
      { message: "Forbidden" },
      { status: 403 }
    );
  }

  const result = await pool.query(
    "DELETE FROM products WHERE id = $1 RETURNING *",
    [id]
  );

  return NextResponse.json({
    message: "Deleted successfully",
    product: result.rows[0],
  });
}

/* =========================
   PUT (UPDATE PRODUCT) - FIXED
========================= */
export async function PUT(req, context) {
  try {
    const { id } = await context.params;

    const user = getUser(req);

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const product = await pool.query(
      "SELECT user_id FROM products WHERE id = $1",
      [id]
    );

    if (product.rowCount === 0) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    if (Number(product.rows[0].user_id) !== Number(user.id)) {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    /* =========================
       ✅ FIX: FORM DATA INSTEAD OF JSON
    ========================= */
    const formData = await req.formData();

    const name = formData.get("name");
    const price = formData.get("price");
    const title = formData.get("title");
    const category = formData.get("category");

    const updated = await pool.query(
      `UPDATE products
       SET name = $1,
           price = $2,
           title = $3,
           category = $4
       WHERE id = $5
       RETURNING *`,
      [name, price, title, category, id]
    );

    return NextResponse.json({
      message: "Updated successfully",
      product: updated.rows[0],
    });

  } catch (err) {
    console.log("UPDATE ERROR:", err);

    return NextResponse.json(
      { message: "Server Error" },
      { status: 500 }
    );
  }
}

