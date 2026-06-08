import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(req) {
  const token = req.cookies.get("token")?.value;

  if (!token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "secret");

    const { payload } = await jwtVerify(token, secret);

    if (!payload?.is_verified) {
      return NextResponse.redirect(new URL("/login", req.url));
    }

  } catch (err) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/profile", "/dashboard/:path*", "/admin/:path*"],
};

export function requireAdmin(user) {
  if (!user || user.role !== "admin") {
    throw new Error("Forbidden");
  }
}