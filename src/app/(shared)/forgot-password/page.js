"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export default function ForgotPassword() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to send reset link.");
      }

      setMessage(data.message);
      setEmail("");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-cover bg-center p-4 relative"
      style={{ backgroundImage: "url('/scoute.png')" }}
    >
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm -z-10" />

      <div className="p-6 sm:p-8 w-full max-w-sm border border-white/30 rounded-2xl shadow-2xl bg-white/10 backdrop-blur-md text-white animate-scale-in">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <h2 className="text-center text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Forgot Password
          </h2>
          <p className="text-sm text-slate-200 text-center mb-2">
            Enter your email address and we'll send you a link to reset your password.
          </p>

          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
          {message && <p className="text-emerald-400 text-sm text-center font-medium">{message}</p>}

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            disabled={loading}
            className="border border-white/30 p-3 sm:p-4 rounded-xl bg-white/20 text-white placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 transition"
          />

          <button
            type="submit"
            disabled={loading}
            className="bg-green-700 text-white p-3 sm:p-4 rounded-xl hover:bg-green-500 disabled:opacity-50 font-semibold transition"
          >
            {loading ? "Sending link..." : "Send Reset Link"}
          </button>

          <button
            type="button"
            onClick={() => router.push("/login")}
            className="text-white hover:text-cyan-300 text-sm font-medium underline transition mt-2 self-center"
          >
            Back to Login
          </button>
        </form>
      </div>
    </div>
  );
}
