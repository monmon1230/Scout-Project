import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import pool from "@/lib/db";

// ============================================
// POST - Add product to cart
// ============================================
export async function POST(req) {
  try {
    const { productId, quantity = 1 } = await req.json();

    // Get user from token
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;

    // Check if product exists
    const productCheck = await pool.query(
      "SELECT id FROM products WHERE id = $1",
      [productId]
    );

    if (productCheck.rows.length === 0) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    // Check if item already in cart
    const existingItem = await pool.query(
      "SELECT * FROM cart WHERE user_id = $1 AND product_id = $2",
      [userId, productId]
    );

    if (existingItem.rows.length > 0) {
      // Update quantity
      const updatedCart = await pool.query(
        "UPDATE cart SET quantity = quantity + $1 WHERE user_id = $2 AND product_id = $3 RETURNING *",
        [quantity, userId, productId]
      );

      return NextResponse.json(
        { message: "Cart updated", cart: updatedCart.rows[0] },
        { status: 200 }
      );
    }

    // Add new item to cart
    const result = await pool.query(
      "INSERT INTO cart (user_id, product_id, quantity) VALUES ($1, $2, $3) RETURNING *",
      [userId, productId, quantity]
    );

    return NextResponse.json(
      { message: "Product added to cart", cart: result.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    console.error("Cart POST error:", error);
    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}

// ============================================
// GET - Fetch user's cart
// ============================================
export async function GET(req) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;

    const result = await pool.query(
      `SELECT c.*, p.name, p.price, p.image, p.category
       FROM cart c
       JOIN products p ON c.product_id = p.id
       WHERE c.user_id = $1
       ORDER BY c.id DESC`,
      [userId]
    );

    return NextResponse.json(
      { cart: result.rows },
      { status: 200 }
    );
  } catch (error) {
    console.error("Cart GET error:", error);
    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}

// ============================================
// DELETE - Remove item from cart
// ============================================
export async function DELETE(req) {
  try {
    const { searchParams } = new URL(req.url);
    const cartId = searchParams.get("id");

    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;

    // Verify ownership
    const cartItem = await pool.query(
      "SELECT * FROM cart WHERE id = $1 AND user_id = $2",
      [cartId, userId]
    );

    if (cartItem.rows.length === 0) {
      return NextResponse.json(
        { message: "Cart item not found" },
        { status: 404 }
      );
    }

    await pool.query("DELETE FROM cart WHERE id = $1", [cartId]);

    return NextResponse.json(
      { message: "Item removed from cart" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Cart DELETE error:", error);
    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}

// ============================================
// PUT - Update cart item quantity
// ============================================
export async function PUT(req) {
  try {
    const { id, quantity } = await req.json();

    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;

    // Verify ownership
    const cartItem = await pool.query(
      "SELECT * FROM cart WHERE id = $1 AND user_id = $2",
      [id, userId]
    );

    if (cartItem.rows.length === 0) {
      return NextResponse.json(
        { message: "Cart item not found" },
        { status: 404 }
      );
    }

    if (quantity <= 0) {
      await pool.query("DELETE FROM cart WHERE id = $1", [id]);
      return NextResponse.json(
        { message: "Item removed from cart" },
        { status: 200 }
      );
    }

    const result = await pool.query(
      "UPDATE cart SET quantity = $1 WHERE id = $2 RETURNING *",
      [quantity, id]
    );

    return NextResponse.json(
      { message: "Cart updated", cart: result.rows[0] },
      { status: 200 }
    );
  } catch (error) {
    console.error("Cart PUT error:", error);
    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}
