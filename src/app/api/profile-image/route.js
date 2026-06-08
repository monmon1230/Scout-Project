import pool from "@/lib/db";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export async function POST(req) {
  try {
    // Extract JWT token from cookies
    const cookieStore = await cookies();
    const token = cookieStore.get("token");

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    let decoded;
    try {
      decoded = jwt.verify(token.value, process.env.JWT_SECRET);
    } catch (error) {
      return NextResponse.json(
        { success: false, message: "Invalid token" },
        { status: 401 }
      );
    }

    const { email, name, image } = await req.json();

    if (!email) {
      return NextResponse.json(
        { success: false, message: "Email is required" },
        { status: 400 }
      );
    }

    // Verify the token email matches the request email
    if (decoded.email !== email) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 403 }
      );
    }

    // Build update query dynamically based on provided fields
    let updateFields = [];
    let values = [];
    let paramCounter = 1;

    if (name) {
      updateFields.push(`name = $${paramCounter}`);
      values.push(name);
      paramCounter++;
    }

    if (image) {
      updateFields.push(`profile_image = $${paramCounter}`);
      values.push(image);
      paramCounter++;
    }

    if (updateFields.length === 0) {
      return NextResponse.json(
        { success: false, message: "No fields to update" },
        { status: 400 }
      );
    }

    // Add email to values for WHERE clause
    values.push(email);

    const query = `
      UPDATE users
      SET ${updateFields.join(", ")}
      WHERE email = $${paramCounter}
      RETURNING id, email, name, profile_image, is_verified
    `;

    const result = await pool.query(query, values);

    if (result.rowCount === 0) {
      return NextResponse.json(
        { success: false, message: "User not found" },
        { status: 404 }
      );
    }

    // Revalidate the profile page to show updated data
    revalidatePath("/profile");

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully",
      user: result.rows[0],
    });

  } catch (error) {
    console.error("Profile update error:", error);

    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}