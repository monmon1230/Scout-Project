"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { FaShoppingCart, FaUsers, FaHome, FaMapMarkedAlt, FaBoxOpen, FaComments, FaUserFriends, FaChartBar, FaCalendarCheck } from "react-icons/fa";
import { useRouter, usePathname } from "next/navigation";
import NotificationPanel from "./NotificationPanel";

const NavBar = ({ user: serverUser }) => {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(serverUser || null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (serverUser) {
      setUser(serverUser);
      return;
    }

    let mounted = true;
    (async () => {
      try {
        const res = await fetch('/api/me', { credentials: 'include' });
        if (!mounted) return;
        const data = await res.json();
        if (data && data.id) {
          setUser(data);
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error('NavBar /api/me error', err);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [serverUser]);

  const closeMenu = () => setOpen(false);

  const handleLogout = async () => {
    try {
      await fetch("/api/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      console.error("Logout failed:", err);
    }

    try {
      localStorage.removeItem("user");
    } catch (e) {}
    closeMenu();
    setUser(null);
    router.push("/login");
  };

  const role = user?.role || "guest";

  const navItems = [
    { href: "/", label: "Home", icon: <FaHome /> },
    { href: "/products", label: "Products", icon: <FaBoxOpen /> },
    { href: "/travels", label: "Travels", icon: <FaMapMarkedAlt /> },
  ];

  if (user) {
    navItems.push({ href: "/friends", label: "Friends", icon: <FaUserFriends /> });
    navItems.push({ href: "/chat", label: "Chat", icon: <FaComments /> });
    
    if (role === "owner" || role === "admin") {
      navItems.push({ href: "/attendance", label: "Attendance", icon: <FaCalendarCheck /> });
      navItems.push({ href: "/dashboard", label: "Dashboard", icon: <FaChartBar /> });
    }
    
    if (role === "owner") {
      navItems.push({ href: "/admin-users", label: "Manage Users", icon: <FaUsers /> });
    }
  }

  const isActive = (href) => {
    if (!pathname) return false;
    if (href === "/" && pathname === "/") return true;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav className="fixed top-0 left-0 w-full z-50 bg-[#0a0a0f]/80 backdrop-blur-md border-b border-white/10 shadow-md">
      <div className="h-16 px-4 sm:px-6 flex items-center justify-between">
        
        {/* Logo / User Profile */}
        <div className="flex items-center gap-3">
          <Link href="/" className="text-white text-lg sm:text-2xl font-bold tracking-wider hover:text-cyan-400 transition">
            Scoute
          </Link>

          {user && (
            <Link href="/profile" className="hidden sm:flex items-center gap-2">
              {user.profile_image ? (
                <img
                  src={user.profile_image}
                  alt={user.name || "User"}
                  className="h-9 w-9 rounded-full object-cover border border-white/20 hover:border-cyan-400 transition"
                />
              ) : (
                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-cyan-500 to-sky-500 flex items-center justify-center text-slate-950 font-bold text-xs hover:scale-105 transition">
                  {(user.name)?.charAt(0)?.toUpperCase() || "U"}
                </div>
              )}
            </Link>
          )}
        </div>

        {/* Desktop Links */}
        <ul className="hidden md:flex items-center gap-4 lg:gap-6 text-sm">
          {navItems.map((item) => (
            <li key={item.href} className="flex items-center">
              <Link
                href={item.href}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition font-medium ${
                  isActive(item.href)
                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                    : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <span>{item.icon}</span>
                <span className="capitalize">{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>

        {/* Desktop Auth & Cart */}
        <div className="hidden md:flex items-center gap-3">
          {user && <NotificationPanel />}
          {user && (
            <Link
              href="/shopping"
              className={`p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 border border-transparent transition relative ${
                isActive("/shopping") ? "text-cyan-400 bg-cyan-500/10 border-cyan-500/20" : ""
              }`}
            >
              <FaShoppingCart className="text-base" />
            </Link>
          )}

          {user ? (
            <button
              onClick={handleLogout}
              className="bg-red-500/10 text-red-400 border border-red-500/20 px-4 py-2 rounded-xl font-semibold hover:bg-red-500 hover:text-white transition text-sm"
            >
              Logout
            </button>
          ) : (
            <Link
              href="/login"
              className="bg-cyan-500 text-slate-950 px-4 py-2 rounded-xl font-bold hover:brightness-110 transition text-sm"
            >
              Join Scouts
            </Link>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="md:hidden text-white text-2xl p-2 focus:outline-none"
        >
          {open ? '✕' : '☰'}
        </button>
      </div>

      {/* Mobile Menu */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out ${
          open ? 'max-h-[550px] opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-4 py-4 bg-slate-950/90 border-t border-white/10 space-y-3">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition ${
                  isActive(item.href)
                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span className="capitalize text-sm font-semibold">{item.label}</span>
              </Link>
            ))}

            {user && (
              <Link
                href="/shopping"
                onClick={closeMenu}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition ${
                  isActive("/shopping")
                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <FaShoppingCart className="text-base" />
                <span className="text-sm font-semibold">Shopping Cart</span>
              </Link>
            )}

            <div className="pt-3 border-t border-white/10 mt-2">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 px-2">
                    {user.profile_image ? (
                      <img
                        src={user.profile_image}
                        alt={user.name}
                        className="h-10 w-10 rounded-full object-cover border border-white/10"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-cyan-500 to-sky-500 flex items-center justify-center font-bold text-slate-950">
                        {(user.name)?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                    )}
                    <div>
                      <p className="text-white text-sm font-bold">{user?.name}</p>
                      <p className="text-xxs text-slate-400 truncate max-w-[180px]">{user?.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="bg-red-500 text-white py-2 px-4 rounded-xl font-semibold w-full text-sm mt-2"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={closeMenu}
                  className="block w-full bg-cyan-500 text-slate-950 py-2.5 rounded-xl font-bold text-center text-sm"
                >
                  Join Scouts
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default NavBar;