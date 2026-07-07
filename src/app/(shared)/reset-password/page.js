"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setError("Reset token is missing from the URL.");
    }
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      setError("Token is missing.");
      return;
    }

    if (!password.trim() || !confirmPassword.trim()) {
      setError("All fields are required.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to reset password.");
      }

      setMessage(data.message);
      setPassword("");
      setConfirmPassword("");

      // Redirect to login after 3 seconds
      setTimeout(() => {
        router.push("/login");
      }, 3000);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <h2 className="text-center text-2xl sm:text-3xl font-bold tracking-tight text-white">
        Reset Password
      </h2>
      <p className="text-sm text-slate-200 text-center mb-2">
        Enter and confirm your new password below.
      </p>

      {error && <p className="text-red-400 text-sm text-center">{error}</p>}
      {message && (
        <div className="text-center space-y-2">
          <p className="text-emerald-400 text-sm font-medium">{message}</p>
          <p className="text-xs text-slate-300">Redirecting to login page...</p>
        </div>
      )}

      <input
        type="password"
        placeholder="New Password"
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          setError("");
        }}
        disabled={loading || !token}
        className="border border-white/30 p-3 sm:p-4 rounded-xl bg-white/20 text-white placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 transition"
      />

      <input
        type="password"
        placeholder="Confirm New Password"
        value={confirmPassword}
        onChange={(e) => {
          setConfirmPassword(e.target.value);
          setError("");
        }}
        disabled={loading || !token}
        className="border border-white/30 p-3 sm:p-4 rounded-xl bg-white/20 text-white placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 transition"
      />

      <button
        type="submit"
        disabled={loading || !token}
        className="bg-green-700 text-white p-3 sm:p-4 rounded-xl hover:bg-green-500 disabled:opacity-50 font-semibold transition"
      >
        {loading ? "Resetting..." : "Reset Password"}
      </button>

      <button
        type="button"
        onClick={() => router.push("/login")}
        className="text-white hover:text-cyan-300 text-sm font-medium underline transition mt-2 self-center"
      >
        Back to Login
      </button>
    </form>
  );
}

export default function ResetPassword() {
  return (
    <div
      className="min-h-screen flex items-center justify-center bg-cover bg-center p-4 relative"
      style={{ backgroundImage: "url('/scoute.png')" }}
    >
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm -z-10" />

      <div className="p-6 sm:p-8 w-full max-w-sm border border-white/30 rounded-2xl shadow-2xl bg-white/10 backdrop-blur-md text-white animate-scale-in">
        <Suspense fallback={<p className="text-center text-white">Loading...</p>}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
