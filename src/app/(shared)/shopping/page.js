"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { FaTrash, FaPlus, FaMinus, FaArrowLeft, FaShoppingCart } from "react-icons/fa";
import Link from "next/link";

export default function ShoppingCart() {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState("");
  const [totalItems, setTotalItems] = useState(0);
  const router = useRouter();

  // ============================================
  // Fetch cart items
  // ============================================
const fetchCart = useCallback(async () => {
  try {
    setLoading(true);

    const response = await fetch("/api/cart", {
      method: "GET",
      credentials: "include",
    });

    if (!response.ok) {
      throw new Error("Failed to fetch cart");
    }

    const data = await response.json();
    const items = data.cart || [];

    setCartItems(items);
    setTotalItems(items.length);
  } catch (error) {
    console.error("Fetch cart error:", error);
    setNotification("❌ Error loading cart");
  } finally {
    setLoading(false);
  }
}, []);

  useEffect(() => {
    fetchCart();
    // Refresh cart every 5 seconds to stay in sync
    const interval = setInterval(fetchCart, 5000);
    return () => clearInterval(interval);
  }, [fetchCart]);

  // ============================================
  // Update quantity
  // ============================================
  const updateQuantity = async (cartId, newQuantity) => {
    if (newQuantity < 1) return;

    try {
      const response = await fetch("/api/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id: cartId, quantity: newQuantity }),
      });

      if (!response.ok) throw new Error("Failed to update");

      setCartItems((prev) =>
        prev.map((item) =>
          item.id === cartId ? { ...item, quantity: newQuantity } : item
        )
      );
      setNotification("✅ Quantity updated");
      setTimeout(() => setNotification(""), 2000);
    } catch (error) {
      console.error("Update error:", error);
      setNotification("❌ Error updating quantity");
      fetchCart(); // Refresh if error
    }
  };

  // ============================================
  // Remove item
  // ============================================
  const removeItem = async (cartId) => {
    try {
      const response = await fetch(`/api/cart?id=${cartId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) throw new Error("Failed to remove");

      setCartItems((prev) => prev.filter((item) => item.id !== cartId));
      setNotification("✅ Item removed");
      setTimeout(() => setNotification(""), 2000);
    } catch (error) {
      console.error("Remove error:", error);
      setNotification("❌ Error removing item");
      fetchCart(); // Refresh if error
    }
  };

  // ============================================
  // Calculate totals
  // ============================================
  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const tax = subtotal * 0.1;
  const total = subtotal + tax;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-500 via-green-500 to-teal-500 flex items-center justify-center pt-20">
        <div className="text-center">
          <div className="animate-spin text-6xl mb-4">🛒</div>
          <p className="text-emerald-800 font-bold">Loading your cart...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white/95 border-2 border-emerald-300/60 rounded-2xl shadow-lg overflow-hidden">
      {/* Notification */}
      {notification && (
        <div className="fixed top-5 right-5 bg-gradient-to-r from-emerald-500 to-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-bounce">
          {notification}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 md:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 text-emerald-700 hover:text-emerald-900 font-semibold mb-2 transition"
            >
              <FaArrowLeft /> Go Back
            </button>
            <h1 className="text-4xl font-black text-emerald-900">🛒 Shopping Cart</h1>
            <p className="text-emerald-600 mt-2">{cartItems.length} items in your cart</p>
          </div>
        </div>

        {cartItems.length === 0 ? (
          <div className="bg-white/90 border-2 border-emerald-300/60 rounded-2xl p-12 text-center shadow-lg">
            <div className="text-7xl mb-4">📭</div>
            <p className="text-emerald-800 text-xl font-bold">Your cart is empty</p>
            <p className="text-emerald-600 mt-2 mb-6">Add some products to get started!</p>
            <button
              onClick={() => router.push("/products")}
              className="bg-gradient-to-r from-emerald-600 to-green-600 text-white px-8 py-3 rounded-lg font-bold hover:shadow-lg transition"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 bg-yellow-400">
            {/* Cart Items */}
            <div className="lg:col-span-2">
              <div className="bg-white/95 border-2 border-emerald-300/60 rounded-2xl shadow-lg overflow-hidden">
                <div className="bg-gradient-to-r from-emerald-600 via-green-600 to-teal-700 px-8 py-6">
                  <h2 className="text-2xl font-black text-white">Items</h2>
                </div>

                <div className="divide-y divide-emerald-200/50">
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-6 hover:bg-emerald-50/50 transition"
                    >
                      <div className="flex gap-4">
                        {/* Product Image */}
                        <div className="w-24 h-24 bg-blue-800 rounded-lg overflow-hidden flex-shrink-0">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        {/* Product Info */}
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h3 className="text-emerald-900 font-bold text-lg">
                                {item.name}
                              </h3>
                              <p className="text-emerald-600 text-sm">
                                {item.category}
                              </p>
                            </div>
                            <button
                              onClick={() => removeItem(item.id)}
                              className="text-red-500 hover:text-red-700 hover:scale-110 transition"
                            >
                              <FaTrash size={18} />
                            </button>
                          </div>

                          {/* Quantity & Price */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-300/60 rounded-lg p-2">
                              <button
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity - 1)
                                }
                                className="text-emerald-600 hover:text-emerald-900 transition"
                              >
                                <FaMinus size={14} />
                              </button>
                              <span className="w-8 text-center font-bold text-emerald-900">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity + 1)
                                }
                                className="text-emerald-600 hover:text-emerald-900 transition"
                              >
                                <FaPlus size={14} />
                              </button>
                            </div>

                            <div className="text-right">
                              <p className="text-emerald-600 text-sm">
                                ${item.price} each
                              </p>
                              <p className="text-emerald-900 font-black text-xl">
                                ${(item.price * item.quantity).toFixed(2)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-white/95 border-2 border-emerald-300/60 rounded-2xl shadow-lg overflow-hidden sticky top-32">
                <div className="bg-gradient-to-r from-emerald-600 via-green-600 to-teal-700 px-8 py-6">
                  <h2 className="text-2xl font-black text-white">Order Summary</h2>
                </div>

                <div className="p-6 space-y-4">
                  <div className="flex justify-between text-emerald-700">
                    <span>Subtotal</span>
                    <span className="font-bold">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>Tax (10%)</span>
                    <span className="font-bold">${tax.toFixed(2)}</span>
                  </div>
                  <div className="border-t-2 border-emerald-200/50 pt-4 flex justify-between text-emerald-900">
                    <span className="font-black text-lg">Total</span>
                    <span className="font-black text-2xl text-emerald-600">
                      ${total.toFixed(2)}
                    </span>
                  </div>

                  <button 
                    onClick={() => router.push("/checkout")}
                    className="w-full bg-gradient-to-r from-emerald-600 to-green-600 text-white font-bold py-3 rounded-lg hover:shadow-lg transition mt-6"
                  >
                    Proceed to Checkout
                  </button>

                  <button
                    onClick={() => router.push("/products")}
                    className="w-full border-2 border-emerald-300 text-emerald-700 font-bold py-3 rounded-lg hover:bg-emerald-50 transition"
                  >
                    Continue Shopping
                  </button>

                  {/* Free Shipping Badge */}
                  <div className="bg-green-50 border border-green-300/60 rounded-lg p-4 text-center">
                    <p className="text-green-700 font-bold text-sm">
                      ✅ Free Shipping on orders over $50
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
