import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import pool from "@/lib/db";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { id: null, role: "guest", email: null, name: null, profile_image: null },
        { status: 200 }
      );
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");

    const result = await pool.query(
      "SELECT id, name, email, role, profile_image, is_verified, status FROM users WHERE id = $1",
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { id: null, role: "guest", email: null, name: null, profile_image: null },
        { status: 200 }
      );
    }

    const user = result.rows[0];

    if (user.status === "suspended") {
      const response = NextResponse.json(
        { id: null, role: "guest", email: null, name: null, profile_image: null, error: "Suspended" },
        { status: 200 }
      );
      response.cookies.set("token", "", { maxAge: 0, path: "/" });
      return response;
    }

    return NextResponse.json({
      id: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
      profile_image: user.profile_image,
      is_verified: user.is_verified,
      status: user.status,
    });
  } catch (err) {
    console.error("ME ERROR:", err);

    return NextResponse.json(
      { id: null, role: "guest", email: null, name: null, profile_image: null },
      { status: 200 }
    );
  }
}