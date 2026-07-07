import pool from "@/lib/db";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

/* =========================
   AUTH HELPER
========================= */
async function getUser(req) {
  const token = req.cookies.get("token")?.value;

  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

/* =========================
   PERMISSIONS HELPERS
========================= */
function canModify(user) {
  return user?.role === "owner" || user?.role === "admin";
}

/* =========================
   GET PRODUCT
========================= */
export async function GET(req, context) {
  try {
    const { id } = await context.params;

    const result = await pool.query(
      `
      SELECT p.*, u.name AS owner_name
      FROM products p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.id = $1
      `,
      [id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(result.rows[0]);
  } catch {
    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}

/* =========================
   DELETE PRODUCT
========================= */
export async function DELETE(req, context) {
  try {
    const { id } = await context.params;
    const user = await getUser(req);

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!canModify(user)) {
      return NextResponse.json(
        { message: "Forbidden - admin/owner only" },
        { status: 403 }
      );
    }

    const product = await pool.query(
      "SELECT * FROM products WHERE id = $1",
      [id]
    );

    if (product.rowCount === 0) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    let deleted;

    if (user.role === "owner") {
      deleted = await pool.query(
        "DELETE FROM products WHERE id = $1 RETURNING *",
        [id]
      );
    } else {
      deleted = await pool.query(
        "DELETE FROM products WHERE id = $1 AND user_id = $2 RETURNING *",
        [id, user.id]
      );
    }

    if (deleted.rowCount === 0) {
      return NextResponse.json(
        {
          message: "You are not allowed to delete this product",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      message: "Deleted successfully",
      product: deleted.rows[0],
    });
  } catch {
    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}

/* =========================
   UPDATE PRODUCT
========================= */
export async function PUT(req, context) {
  try {
    const { id } = await context.params;
    const user = await getUser(req);

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!canModify(user)) {
      return NextResponse.json(
        { message: "Forbidden - admin/owner only" },
        { status: 403 }
      );
    }

    const productCheck = await pool.query(
      "SELECT * FROM products WHERE id = $1",
      [id]
    );

    if (productCheck.rowCount === 0) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    const formData = await req.formData();

    const name = formData.get("name");
    const title = formData.get("title");
    const description = formData.get("description");
    const price = formData.get("price");
    const category = formData.get("category");

    // استلام الصور
    const images = formData.getAll("images");

    let imageUrls = [];

    if (images.length > 0) {
      imageUrls = images.map((image) => image.name);
    } else {
      // لو مفيش صور جديدة نخلي القديمة زي ما هي
      imageUrls = productCheck.rows[0].images || [];
    }

    let updated;

    if (user.role === "owner") {
      updated = await pool.query(
        `
        UPDATE products
        SET name = $1,
            title = $2,
            description = $3,
            price = $4,
            category = $5,
            images = $6
        WHERE id = $7
        RETURNING *
        `,
        [
          name,
          title,
          description,
          price,
          category,
          imageUrls,
          id,
        ]
      );
    } else {
      updated = await pool.query(
        `
        UPDATE products
        SET name = $1,
            title = $2,
            description = $3,
            price = $4,
            category = $5,
            images = $6
        WHERE id = $7
        AND user_id = $8
        RETURNING *
        `,
        [
          name,
          title,
          description,
          price,
          category,
          imageUrls,
          id,
          user.id,
        ]
      );
    }

    if (updated.rowCount === 0) {
      return NextResponse.json(
        { message: "Not allowed to update this product" },
        { status: 403 }
      );
    }

    return NextResponse.json({
      message: "Updated successfully",
      product: updated.rows[0],
    });
  } catch (error) {
    console.log(error);

    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}