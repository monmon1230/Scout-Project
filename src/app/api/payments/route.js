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
    if (!user) return NextResponse.json({ message: "Not authenticated" }, { status: 401 });

    let result;

    if (user.role === "owner") {
      // Owner sees all payments
      result = await pool.query(
        `SELECT p.*, u.name AS user_name, u.email AS user_email
         FROM payments p
         JOIN users u ON p.user_id = u.id
         ORDER BY p.created_at DESC`
      );
    } else {
      // Users see their own payments
      result = await pool.query(
        `SELECT * FROM payments 
         WHERE user_id = $1 
         ORDER BY created_at DESC`,
        [user.id]
      );
    }

    return NextResponse.json({ success: true, payments: result.rows });
  } catch (err) {
    console.error("GET /api/payments error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const user = getUser(req);
    if (!user) return NextResponse.json({ message: "Not authenticated" }, { status: 401 });

    if (user.role !== "owner") {
      return NextResponse.json({ message: "Forbidden: Only owners can manage payments" }, { status: 403 });
    }

    const { id, status } = await req.json();
    const allowed = ["Pending", "Paid", "Failed", "Refunded"];

    if (!id || !allowed.includes(status)) {
      return NextResponse.json({ message: "Invalid parameters" }, { status: 400 });
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // 1. Update Payment Status
      const paymentRes = await client.query(
        `UPDATE payments SET status = $1 WHERE id = $2 RETURNING *`,
        [status, id]
      );

      if (paymentRes.rowCount === 0) {
        throw new Error("Payment record not found");
      }

      const payment = paymentRes.rows[0];

      // 2. If it's linked to an Order, update order status
      if (payment.order_id) {
        let orderStatus = "Pending";
        if (status === "Paid") orderStatus = "Paid";
        if (status === "Failed") orderStatus = "Cancelled";
        if (status === "Refunded") orderStatus = "Cancelled";

        await client.query(
          `UPDATE orders SET status = $1 WHERE id = $2`,
          [orderStatus, payment.order_id]
        );
      }

      // 3. Create real-time notification record
      await client.query(
        `INSERT INTO notifications (user_id, type, content) 
         VALUES ($1, 'payment_success', $2)`,
        [payment.user_id, `Payment for Transaction #${payment.payment_id} updated to: ${status}`]
      );

      await client.query("COMMIT");
      return NextResponse.json({ success: true, message: "Payment status updated", payment });
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("PUT /api/payments error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}
