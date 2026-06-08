import db from "@/lib/db";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { productId } = await req.json();

    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json({ rating: 0 });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return NextResponse.json({ rating: 0 });
    }

    const userId = decoded.id;

    const result = await db.query(
      `
      SELECT value
      FROM ratings
      WHERE user_id = $1 AND product_id = $2
      `,
      [userId, productId]
    );

    return NextResponse.json({
      rating: result.rows[0]?.value || 0,
    });

  } catch (err) {
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}