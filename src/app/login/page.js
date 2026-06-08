"use client";

import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import LoadingPage from "./loading";

export default function Login() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState("");

  // splash loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setPageLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  // validation
  const validateForm = () => {
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please fill all fields");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      setError("Invalid email format");
      return false;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return false;
    }

    return true;
  };

  // login request
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include", // مهم جدًا للكوكيز
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Login failed");
        return;
      }

      // success
      setEmail("");
      setPassword("");

      router.push("/");
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  if (pageLoading) {
    return <LoadingPage />;
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-cover bg-center p-4"
      style={{
        backgroundImage: "url('/scoute.png')",
      }}
    >
      <div className="p-6 sm:p-8 w-full max-w-sm border border-white/30 rounded-2xl shadow-2xl bg-white/10 backdrop-blur-md">

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 sm:gap-6"
        >
          <h2 className="text-center text-2xl sm:text-4xl font-bold text-white">
            Login
          </h2>

          {error && (
            <p className="text-red-400 text-center">
              {error}
            </p>
          )}

          {/* email */}
          <input
            className="border border-white/30 p-3 sm:p-4 rounded-md bg-white/20 text-white placeholder-white"
            placeholder="Your Email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
          />

          {/* password */}
          <input
            type="password"
            className="border border-white/30 p-3 sm:p-4 rounded-md bg-white/20 text-white placeholder-white"
            placeholder="Your Password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError("");
            }}
          />

          {/* submit */}
          <button
            type="submit"
            disabled={loading}
            className="bg-green-700 text-white p-3 sm:p-4 rounded-md hover:bg-green-500 disabled:opacity-50 font-semibold transition"
          >
            {loading ? "Logging in..." : "Login"}
          </button>

          {/* register */}
          <button
            type="button"
            onClick={() => router.push("/register")}
            className="bg-gray-200 text-green-600 font-bold p-3 rounded-md hover:bg-gray-300 transition"
          >
            Create Account
          </button>
        </form>
      </div>
    </div>
  );
}