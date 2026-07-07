"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function Sidebar({ 
  title = "Panel",
  links = [],
  bgImage = "/sidebar.png"
}) {
  const [role, setRole] = useState(null);

  useEffect(() => {
    const getUser = async () => {
      try {
        const res = await fetch("/api/me", { credentials: "include" });
        if (!res.ok) return;
        const data = await res.json();
        setRole(data.role);
      } catch (err) {
        console.log(err);
      }
    };
    getUser();
  }, []);

  return (
    <div 
      className="w-64 min-h-[90vh] bg-cover bg-slate-400 bg-center flex flex-col p-5 m-6 rounded-xl"
      style={{ backgroundImage: `url('${bgImage}')` }}
    >
      <h2 className="text-xl font-bold mt-4 flex justify-center text-yellow-400">
        {title}
      </h2>

      <nav className="flex flex-col gap-4 mt-6">
        {links.map((link, index) => {
          // Check لو الـ link محتاج role معين
          if (link.showFor && !link.showFor.includes(role)) return null;
          
          // Check لو الـ link يتخفي لـ roles معينة
          if (link.hideFor && link.hideFor.includes(role)) return null;

          return (
            <Link 
              key={index} 
              href={link.href} 
              className="text-white hover:text-yellow-300 transition-colors py-2 px-3 rounded-lg hover:bg-white/10"
            >
              <span className="mr-2">{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}