import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(req) {
  const token = req.cookies.get("token")?.value;
  const url = req.nextUrl.clone();

  // If no token, redirect to login
  if (!token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "secret");
    const { payload } = await jwtVerify(token, secret);

    // Ensure account is verified
    if (!payload?.is_verified) {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    // Build a minimal user object from the token payload
    const user = {
      id: payload?.id || null,
      email: payload?.email || null,
      role: payload?.role || "user",
      is_verified: !!payload?.is_verified,
    };

    const pathname = req.nextUrl.pathname;

    // Route protection: only owner can access /dashboard and /admin-users
    if ((pathname === "/dashboard" || pathname === "/admin-users") && user.role !== "owner") {
      return NextResponse.redirect(new URL("/profile", req.url));
    }

    // Inject user info into the request headers so downstream handlers can read it
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-user", encodeURIComponent(JSON.stringify(user)));

    const res = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });

    return res;
  } catch (err) {
    // On any verification error, redirect to login
    console.error("Middleware Auth Error:", err);
    return NextResponse.redirect(new URL("/login", req.url));
  }
}

export const config = {
  // Protect all routes except public paths (login, register, signup, forgot-password, reset-password, static assets, API, and Next internals)
  matcher: [
    '/((?!api|_next|static|favicon.ico|login|register|signup|forgot-password|reset-password|public).*)',
  ],
};

export function requireAdmin(user) {
  if (!user || user.role !== "admin") {
    throw new Error("Forbidden");
  }
}

export function requireOwner(user) {
  if (!user || user.role !== "owner") {
    throw new Error("Forbidden");
  }
}

export function requireAdminOrOwner(user) {
  if (!user || (user.role !== "admin" && user.role !== "owner")) {
    throw new Error("Forbidden");
  }
}
