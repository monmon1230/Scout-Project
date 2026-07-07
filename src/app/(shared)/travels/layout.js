"use client";

import Sidebar from "@/app/Components/admin/SideBar";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function TravelsLayout({ children }) {
  const [role, setRole] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const fetchUser = async () => {
      const res = await fetch("/api/me", {
        credentials: "include",
      });

      const data = await res.json();

      if (res.ok) {
        setRole(data.role);
      }
    };

    fetchUser();
  }, []);

  const travelLinks = [
    {
      href: "/travels",
      label: "All Travels",
      icon: "✈️",
    },
    {
      href: "/travels/create",
      label: "Create Travel",
      icon: "➕",
    },
    {
      href: `/travels/bookings`,
      label:
        role === "owner" || role === "admin"
          ? "History"
          : "My History",
      icon: "🎫",
    },
    {
      href: "/",
      label: "Go Back",
      icon: "🔙",
      onClick:()=>router.back(),
      
    },
  ];

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <Sidebar
        links={travelLinks}
        title="Travel Plan"
        bgImage="/sidebar.png"
      />

      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}