"use client";

import Link from "next/link";
import React, { useState } from "react";
import { FaShoppingCart } from "react-icons/fa";
import { useRouter } from "next/navigation";

const NavBar = ({ user }) => {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const closeMenu = () => setOpen(false);

  // =========================
  // logout
  // =========================
  const handleLogout = async () => {
    try {
      localStorage.removeItem("user");
      closeMenu();
      router.push("/login");
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  return (
    <nav className="absolute top-0 left-0 w-full z-50 px-4 sm:px-6 py-3 sm:py-5">
      <div className="flex items-center justify-between bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl px-4 sm:px-6 py-3 sm:py-4 shadow-lg">
      
        {/* Logo */}
        <div className="text-white text-lg sm:text-2xl font-bold">
        {user && (
  <Link href="/profile">
    {user.profile_image ? (
      <div className="flex items-center gap-2">
        <span className="text-white font-semibold">
          {user.name || user.username}
        </span>

        <img
          src={user.profile_image}
          alt={user.name || user.username}
          className="h-10 w-10 rounded-full object-cover border border-white/20"
        />
      </div>
    ) : (
      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-cyan-500 to-sky-500 flex items-center justify-center text-white font-bold text-sm">
        {(user.name || user.username)?.charAt(0)?.toUpperCase() || "U"}
      </div>
    )}
  </Link>
)}
        </div>

        {/* Desktop Links */}
        <ul className="hidden md:flex items-center gap-4 lg:gap-8 text-white font-medium text-sm lg:text-base">
          {["products", "travels", "learn", "buy", "asks", "objects"].map((item) => (
            <li key={item} className="hover:text-green-400 transition capitalize">
              <Link href={`/${item}`}>
                {item}
              </Link>
            </li>
          ))}
        </ul>

        {/* Desktop Auth */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link href="/shopping" className="text-white hover:text-green-400 transition text-2xl">
                <FaShoppingCart />
              </Link>

              <button
                onClick={handleLogout}
                className="bg-red-500 px-4 py-2 rounded-xl text-white font-semibold hover:bg-red-600 transition"
              >
                Logout
              </button>
            </>
          ) : (
            <Link href="/login">
              <button className="bg-green-600 px-4 lg:px-5 py-2 rounded-xl text-white font-semibold hover:bg-green-500 transition text-sm lg:text-base">
                Join Scouts
              </button>
            </Link>
          )}
        </div>

        {/* Mobile Toggle Button */}
        <button
          onClick={() => setOpen(!open)}
          className="md:hidden text-white text-2xl sm:text-3xl transition"
        >
          {open ? "✕" : "☰"}
        </button>
      </div>

      {/* Mobile Menu */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out ${
          open ? "max-h-96 opacity-100 mt-3" : "max-h-0 opacity-0"
        }`}
      >
        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 sm:p-5 flex flex-col gap-3 sm:gap-4 text-white text-sm sm:text-base">

          {["products", "travels", "learn", "buy", "asks"].map((item) => (
            <Link
              key={item}
              href={`/${item}`}
              onClick={closeMenu}
              className="hover:text-green-400 transition capitalize"
            >
              {item}
            </Link>
          ))}

          {user && (
            <Link
              href="/shopping"
              onClick={closeMenu}
              className="hover:text-green-400 transition flex items-center gap-2"
            >
              <FaShoppingCart /> Shopping Cart
            </Link>
          )}

          {user ? (
            <>
              <div className="flex items-center justify-center gap-3 border-b border-white/10 pb-3">
                {user.profile_image ? (
                  <img
                    src={user.profile_image}
                    alt={user.name || user.username}
                    className="h-12 w-12 rounded-full object-cover border border-white/20"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-gradient-to-br from-cyan-500 to-sky-500 flex items-center justify-center text-white font-bold">
                    {(user.name || user.username)?.charAt(0)?.toUpperCase() || "U"}
                  </div>
                )}
                <div>
                  <p className="text-white font-semibold">{user?.name || user?.username}</p>
                  <p className="text-xs text-slate-300">{user?.email}</p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="bg-red-500 px-4 py-2 rounded-xl text-white font-semibold w-full hover:bg-red-600 transition"
              >
                Logout
              </button>
            </>
          ) : (
            <Link href="/login" onClick={closeMenu}>
              <button className="bg-green-600 px-4 sm:px-5 py-2 sm:py-3 rounded-xl text-white font-semibold w-full hover:bg-green-500 transition text-sm sm:text-base">
                Join Scouts
              </button>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default NavBar;