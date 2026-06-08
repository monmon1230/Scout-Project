import db from "@/lib/db";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { productId, value } = await req.json();

    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json({ success: false });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;

    const result = await db.query(
      `
      INSERT INTO ratings (user_id, product_id, value)
      VALUES ($1, $2, $3)
      ON CONFLICT (user_id, product_id)
      DO UPDATE SET value = EXCLUDED.value
      RETURNING *
      `,
      [userId, productId, value]
    );

    return NextResponse.json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    return NextResponse.json({ success: false, error: err.message });
  }
}