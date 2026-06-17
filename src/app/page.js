import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import pool from "@/lib/db";

import NavBar from "@/app/Components/shared/NavBar";

export default async function Home() {
  // =========================
  // Get token from cookies
  // =========================
  const cookieStore = await cookies();
  const token = cookieStore.get?.("token")?.value;

  let user = null;
  // let isAdmin = false;
  let isOwner=false;

  // لو مفيش توكن
  if (!token) {
    redirect("/login");
  }

  try {
    // =========================
    // Verify JWT
    // =========================
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "secret"
    );

    // =========================
    // Fetch user from DB
    // =========================
    const result = await pool.query(
      `
      SELECT id, name, email, role, profile_image, is_verified
      FROM users
      WHERE email = $1
      `,
      [decoded.email]
    );

    // {if user is not exist in database,will back to login page}
    if (result.rows.length === 0) {
      redirect("/login");
    }

    user = result.rows[0];

    // =========================
    // Check verification
    // =========================
    if (!user.is_verified) {
      redirect("/login");
    }

    // =========================
    // Check admin
    // =========================
    isOwner = user.role === "owner";
//{if the user is not admin, will back to login page}
    if (!isOwner) {
      redirect("/login");
    }

  } catch (err) {
    console.log("Auth error:", err);
    redirect("/login");
  }

  return (
    <div
      className="min-h-screen bg-cover bg-center flex flex-col"
      style={{
        backgroundImage: "url('/productbg.png')",
      }}
    >
      <NavBar user={user} />

      <div className="flex-1 flex flex-col items-center justify-center text-white">
        <h1 className="text-4xl font-bold mb-6">
          {isOwner ? (
            <span className="text-yellow-400">
              ✨ Welcome Owner ✨
            </span>
          ) : user ? (
            <span className="text-blue-400">
              👋 Welcome User 👋
            </span>
          ) : (
            <span className="text-gray-400">
              Welcome Guest
            </span>
          )}
        </h1>
      </div>
    </div>
  );
}