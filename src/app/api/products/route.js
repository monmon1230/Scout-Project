import pool from "@/lib/db";
import { NextResponse } from "next/server";
import cloudinary from "@/lib/cloudinary";
import jwt from "jsonwebtoken";

function getUser(req) {
  const token = req.cookies.get("token")?.value;
  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_SECRET || "secret");
  } catch {
    return null;
  }
}

/* =========================
   GET PRODUCTS
========================= */
export async function GET(req) {
  try {
    const user = getUser(req);
    const { searchParams } = new URL(req.url);

    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "6");
    const search = searchParams.get("search") || "";
    const offset = (page - 1) * limit;

    let query = "";
    let countQuery = "";
    let values = [];
    let countValues = [];

    // OWNER => يشوف كل المنتجات
    if (user?.role === "owner") {
      query = `
        SELECT p.*, u.name AS owner_name
        FROM products p
        LEFT JOIN users u ON p.user_id = u.id
        WHERE p.name ILIKE $1
        ORDER BY p.id DESC
        LIMIT $2 OFFSET $3
      `;

      countQuery = `
        SELECT COUNT(*)
        FROM products
        WHERE name ILIKE $1
      `;

      values = [`%${search}%`, limit, offset];
      countValues = [`%${search}%`];
    }

    // ADMIN => يشوف منتجاته فقط
    else if (user?.role === "admin") {
      query = `
        SELECT p.*, u.name AS owner_name
        FROM products p
        LEFT JOIN users u ON p.user_id = u.id
        WHERE p.user_id = $1
        AND p.name ILIKE $2
        ORDER BY p.id DESC
        LIMIT $3 OFFSET $4
      `;

      countQuery = `
        SELECT COUNT(*)
        FROM products
        WHERE user_id = $1
        AND name ILIKE $2
      `;

      values = [user.id, `%${search}%`, limit, offset];
      countValues = [user.id, `%${search}%`];
    }

    // USER أو Guest => يشوف كل المنتجات
    else {
      query = `
        SELECT p.*, u.name AS owner_name
        FROM products p
        LEFT JOIN users u ON p.user_id = u.id
        WHERE p.name ILIKE $1
        ORDER BY p.id DESC
        LIMIT $2 OFFSET $3
      `;

      countQuery = `
        SELECT COUNT(*)
        FROM products
        WHERE name ILIKE $1
      `;

      values = [`%${search}%`, limit, offset];
      countValues = [`%${search}%`];
    }

    const productsResult = await pool.query(query, values);
    const countResult = await pool.query(countQuery, countValues);

    return NextResponse.json({
      products: productsResult.rows,
      total: Number(countResult.rows[0].count),
      page,
      totalPages: Math.ceil(
        Number(countResult.rows[0].count) / limit
      ),
      role: user?.role || "guest",
    });

  } catch (err) {
    console.log("GET ERROR:", err);

    return NextResponse.json(
      { message: "Server Error" },
      { status: 500 }
    );
  }
}

/* =========================
   POST PRODUCT
========================= */
export async function POST(req) {
  try {
    const user = getUser(req);

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!["admin", "owner"].includes(user.role)) {
      return NextResponse.json(
        {
          message:
            "Forbidden: Only admins and owners can create products",
        },
        { status: 403 }
      );
    }

    const formData = await req.formData();

    const name = formData.get("name");
    const title = formData.get("title") || "";
    const description = formData.get("description") || "";
    const price = Number(formData.get("price"));
    const category = formData.get("category") || "general";
    const image = formData.get("image");

    if (!image) {
      return NextResponse.json(
        { message: "Image is required" },
        { status: 400 }
      );
    }

    const bytes = await image.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadResult = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { folder: "products" },
          (error, result) => {
            if (error) return reject(error);
            resolve(result);
          }
        )
        .end(buffer);
    });

    const imageUrl = uploadResult.secure_url;

    const result = await pool.query(
      `
      INSERT INTO products
      (name, title, description, price, category, image, user_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      RETURNING *
      `,
      [
        name,
        title,
        description,
        price,
        category,
        imageUrl,
        user.id,
      ]
    );

    return NextResponse.json({
      message: "Product created successfully",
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