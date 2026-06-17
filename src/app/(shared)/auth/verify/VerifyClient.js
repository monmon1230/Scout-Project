"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function VerifyClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const emailFromUrl = searchParams?.get("email");
    if (emailFromUrl) {
      setEmail(emailFromUrl);
    }
  }, [searchParams]);

  const handleVerify = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      setStatus("error");
      setMessage("Please enter your email.");
      return;
    }

    if (!code.trim()) {
      setStatus("error");
      setMessage("Please enter the verification code.");
      return;
    }

    if (!/^\d{6}$/.test(code)) {
      setStatus("error");
      setMessage("Code must be exactly 6 digits.");
      return;
    }

    setStatus("verifying");
    setMessage("");

    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          code,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatus("error");
        setMessage(data.message || "Verification failed.");
        return;
      }

      setStatus("success");
      setMessage("✅ Account verified successfully!");

      setTimeout(() => {
        router.push("/profile");
      }, 2000);

    } catch (err) {
      console.error("Verification Error:", err);
      setStatus("error");
      setMessage("Something went wrong.");
    }
  };

  return (
    <div className="text-white max-w-xl mx-auto w-full p-6 bg-black/50 rounded-3xl">
      <h1 className="text-2xl font-bold mb-3">Email Verification</h1>

      <p className="text-gray-300 mb-6">
        Enter your email and the 6-digit code sent to your email.
      </p>

      {status === "verifying" && (
        <p className="text-yellow-300 font-semibold">⏳ Verifying...</p>
      )}

      {message && (
        <p
          className={`font-semibold mb-4 ${
            status === "error" ? "text-red-400" : "text-green-500"
          }`}
        >
          {message}
        </p>
      )}

      {(status === "idle" || status === "error") && (
        <form onSubmit={handleVerify} className="space-y-4">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            disabled={status === "verifying"}
            className="w-full p-4 bg-white/5 border border-white/20 rounded-xl text-white outline-none placeholder-gray-400"
          />

          <input
            type="text"
            inputMode="numeric"
            value={code}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, "");
              if (value.length <= 6) {
                setCode(value);
              }
            }}
            placeholder="000000"
            disabled={status === "verifying"}
            className="w-full p-4 bg-white/5 border border-white/20 rounded-xl text-white text-center text-2xl font-bold tracking-widest outline-none placeholder-gray-400"
          />

          <button
            type="submit"
            disabled={status === "verifying"}
            className="w-full bg-green-600 hover:bg-green-700 transition px-4 py-3 rounded-xl font-semibold"
          >
            Verify Account
          </button>
        </form>
      )}
    </div>
  );
}