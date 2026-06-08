import pool from "@/lib/db";
import { NextResponse } from "next/server";
import cloudinary from "@/lib/cloudinary";
import jwt from "jsonwebtoken";

// =========================
// GET USER FROM TOKEN
// =========================
function getUser(req) {
  const token = req.cookies.get("token")?.value;
  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_SECRET || "secret");
  } catch {
    return null;
  }
}

// =========================
// GET PRODUCTS (FILTERED)
// =========================
export async function GET(req) {
  try {
    const user = getUser(req);

    const { searchParams } = new URL(req.url);

    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "6");
    const search = searchParams.get("search") || "";

    const offset = (page - 1) * limit;

    let query = `
      SELECT *
      FROM products
      WHERE name ILIKE $1
    `;

    let values = [`%${search}%`];

    // 🔥 لو admin → يشوف منتجاته فقط
    if (user?.role === "admin") {
      query += ` AND user_id = $2`;
      values.push(user.id);
    }

    query += `
      ORDER BY id DESC
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `;

    values.push(limit, offset);

    const productsResult = await pool.query(query, values);

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM products WHERE name ILIKE $1`,
      [`%${search}%`]
    );

    const total = Number(countResult.rows[0].count);

    return NextResponse.json({
      products: productsResult.rows,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });

  } catch (err) {
    console.log("GET ERROR:", err);
    return NextResponse.json(
      { message: "Server Error" },
      { status: 500 }
    );
  }
}

// =========================
// CREATE PRODUCT (POST)
// =========================
export async function POST(req) {
  try {
    const user = getUser(req);

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const formData = await req.formData();

    const name = formData.get("name");
    const price = formData.get("price");
    const title = formData.get("title");
    const category = formData.get("category");
    const image = formData.get("image");

    const bytes = await image.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadResult = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: "products" },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        }
      ).end(buffer);
    });

    const imageUrl = uploadResult.secure_url;

    const result = await pool.query(
      `
      INSERT INTO products
      (name, price, title, category, image, user_id)
      VALUES ($1,$2,$3,$4,$5,$6)
      RETURNING *
      `,
      [
        name,
        price,
        title,
        category,
        imageUrl,
        user.id, // 🔥 أهم سطر
      ]
    );

    return NextResponse.json({
      message: "Product created",
      product: result.rows[0],
    });

  } catch (err) {
    console.log("POST ERROR:", err);
    return NextResponse.json(
      { message: "Server Error" },
      { status: 500 }
    );
  }
}

