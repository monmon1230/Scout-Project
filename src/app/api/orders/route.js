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
      // Owner sees all orders
      result = await pool.query(
        `SELECT o.*, u.name AS customer_name, u.email AS customer_email 
         FROM orders o
         JOIN users u ON o.user_id = u.id
         ORDER BY o.created_at DESC`
      );
    } else {
      // Users see their own orders
      result = await pool.query(
        `SELECT * FROM orders 
         WHERE user_id = $1 
         ORDER BY created_at DESC`,
        [user.id]
      );
    }

    return NextResponse.json({ success: true, orders: result.rows });
  } catch (err) {
    console.error("GET /api/orders error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const user = getUser(req);
    if (!user) return NextResponse.json({ message: "Not authenticated" }, { status: 401 });

    const { shippingAddress, phoneNumber, paymentMethod } = await req.json();

    if (!shippingAddress || !phoneNumber || !paymentMethod) {
      return NextResponse.json({ message: "Shipping details and payment method are required" }, { status: 400 });
    }

    // 1. Get cart items
    const cartRes = await pool.query(
      `SELECT c.id AS cart_id, c.quantity, p.id AS product_id, p.name, p.price, p.stock, p.discount
       FROM cart c
       JOIN products p ON c.product_id = p.id
       WHERE c.user_id = $1`,
      [user.id]
    );

    if (cartRes.rows.length === 0) {
      return NextResponse.json({ message: "Your shopping cart is empty" }, { status: 400 });
    }

    const cartItems = cartRes.rows;

    // Check stock for all items
    for (const item of cartItems) {
      if (item.stock < item.quantity) {
        return NextResponse.json(
          { message: `Insufficient stock for product: ${item.name}. Available: ${item.stock}` },
          { status: 400 }
        );
      }
    }

    // Begin Transaction
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // 2. Calculate total amount
      let subtotal = 0;
      for (const item of cartItems) {
        const itemPrice = Number(item.price) * (1 - (Number(item.discount || 0) / 100));
        subtotal += itemPrice * item.quantity;
      }
      const totalAmount = subtotal * 1.1; // Total with 10% tax

      // 3. Insert order
      const orderRes = await client.query(
        `INSERT INTO orders (user_id, total_amount, status, shipping_address, phone_number)
         VALUES ($1, $2, 'Pending', $3, $4) RETURNING *`,
        [user.id, totalAmount, shippingAddress, phoneNumber]
      );
      const order = orderRes.rows[0];

      // 4. Insert order items & Update product stock
      for (const item of cartItems) {
        const finalPrice = Number(item.price) * (1 - (Number(item.discount || 0) / 100));
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price)
           VALUES ($1, $2, $3, $4)`,
          [order.id, item.product_id, item.quantity, finalPrice]
        );

        await client.query(
          `UPDATE products SET stock = stock - $1 WHERE id = $2`,
          [item.quantity, item.product_id]
        );
      }

      // 5. Create Payment record
      const paymentId = "PAY_" + Math.random().toString(36).substring(2, 11).toUpperCase();
      await client.query(
        `INSERT INTO payments (payment_id, user_id, amount, order_id, method, status)
         VALUES ($1, $2, $3, $4, $5, 'Pending')`,
        [paymentId, user.id, totalAmount, order.id, paymentMethod]
      );

      // 6. Clear shopping cart
      await client.query("DELETE FROM cart WHERE user_id = $1", [user.id]);

      // 7. Add notification for purchase
      await client.query(
        `INSERT INTO notifications (user_id, type, content) 
         VALUES ($1, 'product_purchased', $2)`,
        [user.id, `Order #${order.id} placed successfully. Total: EGP ${Number(totalAmount).toFixed(2)}`]
      );

      await client.query("COMMIT");
      return NextResponse.json({ success: true, message: "Order placed successfully", order });
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}
