"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import NavBar from "@/app/Components/shared/NavBar";
import { FaArrowLeft, FaCreditCard, FaMapMarkerAlt, FaPhoneAlt } from "react-icons/fa";

export default function CheckoutPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form fields
  const [shippingAddress, setShippingAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchCheckoutData = async () => {
    try {
      // 1. Fetch current user
      const resMe = await fetch("/api/me");
      if (!resMe.ok) {
        router.push("/login");
        return;
      }
      const dataMe = await resMe.json();
      setCurrentUser(dataMe);

      // 2. Fetch cart
      const resCart = await fetch("/api/cart");
      if (resCart.ok) {
        const dataCart = await resCart.json();
        setCartItems(dataCart.cart || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCheckoutData();
  }, []);

  const subtotal = cartItems.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  const tax = subtotal * 0.1;
  const total = subtotal + tax;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!shippingAddress.trim() || !phoneNumber.trim()) {
      setError("Please fill in your shipping address and phone number.");
      return;
    }

    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingAddress: shippingAddress.trim(),
          phoneNumber: phoneNumber.trim(),
          paymentMethod,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to place order.");

      setMessage("Order placed successfully! Redirecting to products page...");
      setTimeout(() => {
        router.push("/products");
      }, 3000);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050816] flex items-center justify-center text-white">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyan-400"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050816] bg-grid flex flex-col text-white pb-12 relative">
      <div className="absolute top-10 left-1/3 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl -z-10 pointer-events-none" />
      <div className="absolute bottom-10 right-10 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl -z-10 pointer-events-none" />

      <NavBar user={currentUser} />

      <div className="flex-1 max-w-4xl w-full mx-auto px-4 mt-24">
        {/* Navigation back */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-slate-400 hover:text-white transition font-medium mb-6 text-sm"
        >
          <FaArrowLeft /> Back to Shopping Cart
        </button>

        <h1 className="text-3xl font-extrabold text-gradient mb-8">Checkout Order</h1>

        {cartItems.length === 0 ? (
          <div className="glass rounded-3xl p-12 text-center text-slate-400">
            Your cart is empty. Cannot checkout.
          </div>
        ) : (
          <div className="grid md:grid-cols-5 gap-6">
            {/* Checkout Form */}
            <form onSubmit={handlePlaceOrder} className="md:col-span-3 glass rounded-3xl p-6 space-y-6">
              <h2 className="text-lg font-bold text-cyan-300">Shipping & Payment Info</h2>

              {error && <p className="text-red-400 text-sm">{error}</p>}
              {message && <p className="text-emerald-400 text-sm font-semibold">{message}</p>}

              {/* Shipping Address */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <FaMapMarkerAlt /> Delivery Address
                </label>
                <textarea
                  placeholder="Street details, building, city..."
                  value={shippingAddress}
                  onChange={(e) => {
                    setShippingAddress(e.target.value);
                    setError("");
                  }}
                  className="input-field h-24 resize-none"
                  required
                />
              </div>

              {/* Phone Number */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <FaPhoneAlt /> Phone Number
                </label>
                <input
                  type="text"
                  placeholder="01xxxxxxxxx"
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value);
                    setError("");
                  }}
                  className="input-field"
                  required
                />
              </div>

              {/* Payment Method */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <FaCreditCard /> Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="input-field cursor-pointer bg-slate-900"
                >
                  <option value="Cash">Cash on Delivery</option>
                  <option value="Visa">Visa</option>
                  <option value="MasterCard">MasterCard</option>
                  <option value="Vodafone Cash">Vodafone Cash</option>
                  <option value="InstaPay">InstaPay</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-2xl bg-cyan-500 text-slate-950 font-bold hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition text-sm shadow-lg shadow-cyan-500/10"
              >
                {submitting ? "Processing Order..." : "Confirm & Place Order"}
              </button>
            </form>

            {/* Cart Summary Panel */}
            <div className="md:col-span-2 space-y-4">
              <div className="glass rounded-3xl p-6 space-y-4">
                <h2 className="text-lg font-bold text-white mb-2">Order Summary</h2>

                {/* Items Mini List */}
                <div className="max-h-60 overflow-y-auto space-y-3 pr-1">
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex justify-between items-center text-xs">
                      <div className="truncate pr-2">
                        <p className="font-semibold text-slate-200 truncate">{item.name}</p>
                        <p className="text-slate-400">Qty: {item.quantity}</p>
                      </div>
                      <span className="font-bold text-slate-300">
                        EGP {Number(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-white/10 pt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between text-slate-400">
                    <span>Subtotal</span>
                    <span>EGP {subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Tax (10%)</span>
                    <span>EGP {tax.toFixed(2)}</span>
                  </div>
                  <div className="border-t border-dashed border-white/10 pt-3 flex justify-between text-white font-extrabold text-base">
                    <span>Total Amount</span>
                    <span className="text-cyan-400 text-lg">EGP {total.toFixed(2)}</span>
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
