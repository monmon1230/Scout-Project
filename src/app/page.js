import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import pool from "@/lib/db";
import NavBar from "@/app/Components/shared/NavBar";
import Link from "next/link";
import {
  FaComments,
  FaUserFriends,
  FaBoxOpen,
  FaCompass,
  FaCalendarCheck,
  FaSlidersH,
  FaInfoCircle,
  FaUserCircle,
  FaFolderOpen
} from "react-icons/fa";

export default async function Home() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  let user = null;
  let isOwner = false;
  let isAdmin = false;

  // DB Stats
  let travelsCount = 0;
  let productsCount = 0;
  let friendsCount = 0;
  let totalMembers = 0;

  if (!token) {
    redirect("/login");
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");

    const result = await pool.query(
      `SELECT id, name, email, role, profile_image, is_verified FROM users WHERE email = $1`,
      [decoded.email]
    );

    if (result.rows.length === 0) {
      redirect("/login");
    }

    user = result.rows[0];

    if (!user.is_verified) {
      redirect("/login");
    }

    isOwner = user.role === "owner";
    isAdmin = user.role === "admin";

    // Fetch dashboard counters
    const travelsRes = await pool.query("SELECT COUNT(*) FROM travels WHERE is_deleted = FALSE");
    travelsCount = Number(travelsRes.rows[0].count);

    const productsRes = await pool.query("SELECT COUNT(*) FROM products");
    productsCount = Number(productsRes.rows[0].count);

    const membersRes = await pool.query("SELECT COUNT(*) FROM users");
    totalMembers = Number(membersRes.rows[0].count);

    const friendsRes = await pool.query(
      `SELECT COUNT(*) FROM friends 
       WHERE (user_id = $1 OR friend_id = $1) AND status = 'accepted'`,
      [user.id]
    );
    friendsCount = Number(friendsRes.rows[0].count);

  } catch (err) {
    console.log("Auth error:", err);
    redirect("/login");
  }

  // Dashboard shortcuts config
  const shortcuts = [
    {
      title: "Real-time Chat",
      desc: "Connect instantly with other scout members and groups.",
      link: "/chat",
      icon: <FaComments className="text-2xl text-cyan-400" />,
      color: "border-cyan-500/20 bg-cyan-500/5",
    },
    {
      title: "Find & Search Friends",
      desc: "Discover teammates, send request lists, and manage connections.",
      link: "/friends",
      icon: <FaUserFriends className="text-2xl text-emerald-400" />,
      color: "border-emerald-500/20 bg-emerald-500/5",
    },
    {
      title: "Travel & Trips",
      desc: "Roster active scout camps, book seats, and join adventures.",
      link: "/travels",
      icon: <FaCompass className="text-2xl text-amber-400" />,
      color: "border-amber-500/20 bg-amber-500/5",
    },
    {
      title: "Products & Cart",
      desc: "Browse scout gear, uniform accessories, and checkout instantly.",
      link: "/products",
      icon: <FaBoxOpen className="text-2xl text-indigo-400" />,
      color: "border-indigo-500/20 bg-indigo-500/5",
    },
  ];

  // Owner/Admin additional shortcuts
  if (isOwner || isAdmin) {
    shortcuts.push({
      title: "Church Attendance",
      desc: "Record checklists, manage member records, and export CSV sheets.",
      link: "/attendance",
      icon: <FaCalendarCheck className="text-2xl text-pink-400" />,
      color: "border-pink-500/20 bg-pink-500/5",
    });
  }

  if (isOwner) {
    shortcuts.push({
      title: "Owner Analytics",
      desc: "Monitor financial revenues, active online users, and logs feed.",
      link: "/dashboard",
      icon: <FaFolderOpen className="text-2xl text-purple-400" />,
      color: "border-purple-500/20 bg-purple-500/5",
    });
  }

  return (
    <div className="min-h-screen bg-[#050816] bg-grid flex flex-col text-white pb-16 relative">
      {/* Decorative blobs */}
      <div className="absolute top-10 left-1/4 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl -z-10 pointer-events-none" />
      <div className="absolute bottom-20 right-1/4 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl -z-10 pointer-events-none" />

      <NavBar user={user} />

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 mt-24">
        {/* Dynamic Welcome Hero */}
        <div className="glass rounded-3xl p-8 md:p-12 mb-8 flex flex-col md:flex-row items-center justify-between gap-6 border-white/10 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 to-emerald-500/5 -z-10" />
          <div className="space-y-4 text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-cyan-400 uppercase tracking-wider">
              🛡️ {user.role} workspace
            </div>
            <h1 className="text-3xl md:text-5xl font-black text-gradient leading-tight">
              Welcome back, {user.name}!
            </h1>
            <p className="text-slate-400 text-sm md:text-base max-w-xl leading-relaxed">
              Explore your Scout Team dashboard below. Chat in real-time, search for your team friends, view active trip bookings, and manage resources.
            </p>
          </div>

          <div className="flex items-center justify-center">
            {user.profile_image ? (
              <img
                src={user.profile_image}
                alt={user.name}
                className="h-28 w-28 rounded-full object-cover border-4 border-cyan-400/20 shadow-xl shadow-cyan-500/10"
              />
            ) : (
              <div className="h-28 w-28 rounded-full bg-slate-900 border-4 border-cyan-400/20 flex items-center justify-center text-4xl font-bold text-cyan-400 shadow-xl shadow-cyan-500/10">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="glass rounded-2xl p-5 border-white/5 bg-slate-950/20">
            <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Active Camps</p>
            <h3 className="text-2xl font-black text-cyan-400 mt-1">{travelsCount}</h3>
          </div>
          <div className="glass rounded-2xl p-5 border-white/5 bg-slate-950/20">
            <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Scout Gear</p>
            <h3 className="text-2xl font-black text-emerald-400 mt-1">{productsCount}</h3>
          </div>
          <div className="glass rounded-2xl p-5 border-white/5 bg-slate-950/20">
            <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Total Members</p>
            <h3 className="text-2xl font-black text-indigo-400 mt-1">{totalMembers}</h3>
          </div>
          <div className="glass rounded-2xl p-5 border-white/5 bg-slate-950/20">
            <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">My Friends</p>
            <h3 className="text-2xl font-black text-amber-400 mt-1">{friendsCount}</h3>
          </div>
        </div>

        {/* Quick Access Panels */}
        <h2 className="text-xl font-extrabold text-white mb-6 flex items-center gap-2">
          <FaSlidersH className="text-cyan-400" /> Quick Access Modules
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {shortcuts.map((sc, index) => (
            <Link href={sc.link} key={index} className={`glass border rounded-3xl p-6 card-hover flex flex-col justify-between ${sc.color}`}>
              <div>
                <div className="h-12 w-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-5">
                  {sc.icon}
                </div>
                <h3 className="font-bold text-lg text-white mb-2">{sc.title}</h3>
                <p className="text-slate-400 text-xs leading-relaxed">{sc.desc}</p>
              </div>
              <span className="text-[10px] font-bold text-cyan-400 mt-6 inline-flex items-center gap-1.5 hover:underline">
                Open module &rarr;
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
