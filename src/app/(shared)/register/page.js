"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LoadingPage from "../login/loading";

const Register = () => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // =========================
  // fake loading page
  // =========================
  useEffect(() => {
    const timer = setTimeout(() => {
      setPageLoading(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  // =========================
  // validation
  // =========================
  const validateForm = () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError("Please fill all fields");
      return false;
    }

    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      setError("Invalid email format");
      return false;
    }

    if (password.length < 6) {
      setError(
        "Password must be at least 6 characters"
      );
      return false;
    }

    return true;
  };

  // =========================
  // register request
  // =========================
  const handleRegister = async () => {
    if (!validateForm()) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        "/api/register",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            email,
            password,
            name,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(
          data.message ||
            "Registration failed"
        );
        return;
      }

      setSuccess(
        data.message ||
          "Check your email to verify account"
      );

      // reset form
      setEmail("");
      setName("");
      setPassword("");

      router.push(`/auth/verify?email=${encodeURIComponent(email)}`);
    } catch (err) {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // submit form
  // =========================
  const handleSubmit = (e) => {
    e.preventDefault();
    handleRegister();
  };

  if (pageLoading) {
    return <LoadingPage />;
  }

  return (
    <div
      className="
        min-h-screen
        flex
        items-center
        justify-center
        bg-cover
        bg-center
        p-4
      "
      style={{
        backgroundImage:
          "url('/scoute.png')",
      }}
    >
      <div
        className="
          p-6 sm:p-8
          w-full max-w-sm
          border border-white/30
          rounded-2xl
          shadow-2xl
          bg-white/10
          backdrop-blur-md
        "
      >
        <form
          onSubmit={handleSubmit}
          className="
            flex flex-col
            gap-4 sm:gap-6
          "
        >
          <h2
            className="
              text-center
              text-2xl sm:text-4xl
              font-bold
              text-white
            "
          >
            Register
          </h2>

          {/* error */}
          {error && (
            <p className="text-red-400 text-center">
              {error}
            </p>
          )}

          {/* success */}
          {success && (
            <p className="text-green-400 text-center">
              {success}
            </p>
          )}

          {/* name */}
          <input
            className="
              border border-white/30
              p-3 sm:p-4
              rounded-md
              bg-white/20
              text-white
              placeholder-white
            "
            placeholder="Your Name"
            value={name}
            onChange={(e) =>
              setName(e.target.value)
            }
          />

          {/* email */}
          <input
            className="
              border border-white/30
              p-3 sm:p-4
              rounded-md
              bg-white/20
              text-white
              placeholder-white
            "
            placeholder="Your Email"
            value={email}
            onChange={(e) =>
              setEmail(e.target.value)
            }
          />

          {/* password */}
          <input
            type="password"
            className="
              border border-white/30
              p-3 sm:p-4
              rounded-md
              bg-white/20
              text-white
              placeholder-white
            "
            placeholder="Your Password"
            value={password}
            onChange={(e) =>
              setPassword(e.target.value)
            }
          />

          {/* button */}
          <button
            type="submit"
            disabled={loading}
            className="
              bg-green-700
              text-white
              p-3 sm:p-4
              rounded-md
              hover:bg-green-500
              disabled:opacity-50
              font-semibold
              transition
            "
          >
            {loading
              ? "Loading..."
              : "Register"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Register;

