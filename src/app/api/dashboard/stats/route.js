import pool from "@/lib/db";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

function getUser(req) {
  const token = req.cookies.get("token")?.value;
  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_SECRET || "secret");
  } catch (err) {
    return null;
  }
}

export async function GET(req) {
  try {
    const user = getUser(req);
    if (!user || user.role !== "owner") {
      return NextResponse.json({ message: "Forbidden: Owner only access" }, { status: 403 });
    }

    // 1. Core Metrics
    const usersCountRes = await pool.query("SELECT COUNT(*) FROM users");
    const adminsCountRes = await pool.query("SELECT COUNT(*) FROM users WHERE role = 'admin'");
    const productsCountRes = await pool.query("SELECT COUNT(*) FROM products");
    const travelsCountRes = await pool.query("SELECT COUNT(*) FROM travels WHERE is_deleted = FALSE");
    const bookingsCountRes = await pool.query("SELECT COUNT(*) FROM bookings");
    const ordersCountRes = await pool.query("SELECT COUNT(*) FROM orders");
    const revenueRes = await pool.query("SELECT SUM(amount) FROM payments WHERE status = 'Paid'");

    // 2. Church Attendance percentage
    const attendanceRes = await pool.query(`
      SELECT ROUND(AVG(attendance_percentage), 1) AS avg_attendance
      FROM (
        SELECT (COUNT(r.id) FILTER (WHERE r.status = 'present')::numeric / NULLIF(COUNT(r.id), 0)) * 100 AS attendance_percentage
        FROM attendance_events e
        LEFT JOIN attendance_records r ON e.id = r.event_id
        GROUP BY e.id
      ) a
    `);

    // 3. Gather Recent Activities
    const recentSignups = await pool.query("SELECT name, email, created_at FROM users ORDER BY created_at DESC LIMIT 5");
    const recentOrders = await pool.query(
      `SELECT o.id, o.total_amount, o.created_at, u.name AS customer_name 
       FROM orders o
       JOIN users u ON o.user_id = u.id 
       ORDER BY o.created_at DESC LIMIT 5`
    );
    const recentBookings = await pool.query(
      `SELECT b.id, b.seats, b.booked_at, u.name AS customer_name, t.title AS travel_title
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN travels t ON b.travel_id = t.id
       ORDER BY b.booked_at DESC LIMIT 5`
    );

    // Merge activities with tags
    const activities = [];

    recentSignups.rows.forEach((s) => {
      activities.push({
        type: "signup",
        title: "New Scout Signup",
        desc: `${s.name} (${s.email}) joined the system.`,
        date: s.created_at,
      });
    });

    recentOrders.rows.forEach((o) => {
      activities.push({
        type: "order",
        title: "Product Order Placed",
        desc: `Order #${o.id} for EGP ${Number(o.total_amount).toFixed(2)} placed by ${o.customer_name}.`,
        date: o.created_at,
      });
    });

    recentBookings.rows.forEach((b) => {
      activities.push({
        type: "booking",
        title: "Travel Booking Registered",
        desc: `${b.customer_name} booked ${b.seats} seat(s) for travel "${b.travel_title}".`,
        date: b.booked_at,
      });
    });

    // Sort combined activities by date descending
    activities.sort((a, b) => new Date(b.date) - new Date(a.date));

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers: Number(usersCountRes.rows[0].count),
        totalAdmins: Number(adminsCountRes.rows[0].count),
        totalProducts: Number(productsCountRes.rows[0].count),
        totalTravels: Number(travelsCountRes.rows[0].count),
        totalBookings: Number(bookingsCountRes.rows[0].count),
        totalOrders: Number(ordersCountRes.rows[0].count),
        totalRevenue: Number(revenueRes.rows[0].sum || 0),
        avgAttendance: Number(attendanceRes.rows[0].avg_attendance || 0),
      },
      recentActivities: activities.slice(0, 10),
    });
  } catch (err) {
    console.error("GET /api/dashboard/stats error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}
