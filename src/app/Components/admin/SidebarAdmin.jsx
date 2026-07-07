"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

function SidebarAdmin ({ role }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const canCreate = role === "owner" || role === "admin";

  const MenuButton = (
    <button
      aria-label={open ? 'Close menu' : 'Open menu'}
      onClick={() => setOpen(!open)}
      className="md:hidden flex items-center gap-2 px-3 py-2 bg-white/6 rounded-lg"
    >
      {open ? '✕' : '☰'}
      <span className="text-sm">Menu</span>
    </button>
  );

  return (
    <>
      {/* Mobile: small top control under navbar */}
      <div className="md:hidden fixed top-16 left-4 z-40">{MenuButton}</div>

      {/* Mobile overlay drawer */}
      {open && (
        <div className="md:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-white shadow-xl p-5 overflow-auto">
            <h2 className="text-2xl font-bold mb-6">Dashboard</h2>
            <nav className="flex flex-col gap-3">
              <button onClick={() => { setOpen(false); router.push('/travels'); }} className="text-left px-3 py-2 rounded hover:bg-gray-100">Travels</button>
              <button onClick={() => { setOpen(false); router.push('/bookings'); }} className="text-left px-3 py-2 rounded hover:bg-gray-100">My Bookings</button>
              <button onClick={() => { setOpen(false); router.push('/profile'); }} className="text-left px-3 py-2 rounded hover:bg-gray-100">Profile</button>
            </nav>

            {canCreate && (
              <button onClick={() => { setOpen(false); router.push('/travels/create'); }} className="mt-6 w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700">+ Create Travel</button>
            )}
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden md:fixed md:top-16 md:left-0 md:h-[calc(100vh-64px)] md:w-64 md:bg-white md:shadow-lg md:flex md:flex-col md:p-5">
        <h2 className="text-2xl font-bold mb-8">Dashboard</h2>

        <nav className="flex flex-col gap-3 flex-1">
          <button onClick={() => router.push('/travels')} className="text-left px-3 py-2 rounded hover:bg-gray-100">Travels</button>
          <button onClick={() => router.push('/bookings')} className="text-left px-3 py-2 rounded hover:bg-gray-100">My Bookings</button>
          <button onClick={() => router.push('/profile')} className="text-left px-3 py-2 rounded hover:bg-gray-100">Profile</button>
        </nav>

        {canCreate && (
          <button className="mt-auto bg-blue-600 text-white py-2 rounded hover:bg-blue-700">+ Create Travel</button>
        )}
      </aside>
    </>
  );
}

export default SidebarAdmin;