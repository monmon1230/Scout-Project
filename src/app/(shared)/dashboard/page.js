"use client";

import React, { useEffect, useState } from "react";
import NavBar from "@/app/Components/shared/NavBar";
import { useSocket, SocketProvider } from "@/app/Components/shared/SocketContext";
import { FaUsers, FaUserShield, FaBoxOpen, FaMapMarkedAlt, FaTicketAlt, FaCashRegister, FaDollarSign, FaCalendarCheck, FaActivity } from "react-icons/fa";
import { useRouter } from "next/navigation";

function DashboardClient() {
  const router = useRouter();
  const { onlineUsers } = useSocket();
  const [currentUser, setCurrentUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  // Active users mapping from DB details
  const [activeUsersDetails, setActiveUsersDetails] = useState([]);

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch("/api/me");
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data);
        if (data.role !== "owner") {
          router.push("/profile");
        }
      } else {
        router.push("/login");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard/stats");
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setRecentActivities(data.recentActivities || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch profiles of online users to display names instead of raw socket IDs
  const fetchOnlineUsersDetails = async () => {
    if (!onlineUsers || onlineUsers.length === 0) {
      setActiveUsersDetails([]);
      return;
    }

    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        const allUsers = data.users || [];
        const filtered = allUsers.filter((u) => onlineUsers.includes(u.id));
        setActiveUsersDetails(filtered);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUser && currentUser.role === "owner") {
      fetchDashboardData();
    }
  }, [currentUser]);

  useEffect(() => {
    if (onlineUsers.length > 0) {
      fetchOnlineUsersDetails();
    } else {
      setActiveUsersDetails([]);
    }
  }, [onlineUsers]);

  if (loading || !stats) {
    return (
      <div className="min-h-screen bg-[#050816] flex items-center justify-center text-white">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyan-400"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050816] bg-grid flex flex-col text-white pb-12 relative">
      <div className="absolute top-10 left-1/3 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl -z-10 pointer-events-none" />
      <div className="absolute bottom-10 right-10 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl -z-10 pointer-events-none" />

      <NavBar user={currentUser} />

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 mt-24">
        {/* Title */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-gradient">Owner Administrative Dashboard</h1>
          <p className="text-slate-400 mt-1">Real-time overview of Scout members, sales, travels, and systems metrics.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {/* Revenue */}
          <div className="glass rounded-3xl p-5 flex items-center gap-4 card-hover border-emerald-500/10 bg-emerald-500/3">
            <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
              <FaDollarSign className="text-lg" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Revenue</p>
              <h3 className="text-xl font-bold mt-1">EGP {Number(stats.totalRevenue).toFixed(2)}</h3>
            </div>
          </div>

          {/* Members */}
          <div className="glass rounded-3xl p-5 flex items-center gap-4 card-hover">
            <div className="h-12 w-12 rounded-2xl bg-cyan-500/10 flex items-center justify-center text-cyan-400">
              <FaUsers className="text-lg" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Total Users</p>
              <h3 className="text-xl font-bold mt-1">{stats.totalUsers}</h3>
            </div>
          </div>

          {/* Admins */}
          <div className="glass rounded-3xl p-5 flex items-center gap-4 card-hover">
            <div className="h-12 w-12 rounded-2xl bg-purple-500/10 flex items-center justify-center text-purple-400">
              <FaUserShield className="text-lg" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Admins</p>
              <h3 className="text-xl font-bold mt-1">{stats.totalAdmins}</h3>
            </div>
          </div>

          {/* Products */}
          <div className="glass rounded-3xl p-5 flex items-center gap-4 card-hover">
            <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
              <FaBoxOpen className="text-lg" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Products</p>
              <h3 className="text-xl font-bold mt-1">{stats.totalProducts}</h3>
            </div>
          </div>

          {/* Travels */}
          <div className="glass rounded-3xl p-5 flex items-center gap-4 card-hover">
            <div className="h-12 w-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-400">
              <FaMapMarkedAlt className="text-lg" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Travels</p>
              <h3 className="text-xl font-bold mt-1">{stats.totalTravels}</h3>
            </div>
          </div>

          {/* Bookings */}
          <div className="glass rounded-3xl p-5 flex items-center gap-4 card-hover">
            <div className="h-12 w-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400">
              <FaTicketAlt className="text-lg" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Bookings</p>
              <h3 className="text-xl font-bold mt-1">{stats.totalBookings}</h3>
            </div>
          </div>

          {/* Orders */}
          <div className="glass rounded-3xl p-5 flex items-center gap-4 card-hover">
            <div className="h-12 w-12 rounded-2xl bg-teal-500/10 flex items-center justify-center text-teal-400">
              <FaCashRegister className="text-lg" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Orders</p>
              <h3 className="text-xl font-bold mt-1">{stats.totalOrders}</h3>
            </div>
          </div>

          {/* Attendance Gauge */}
          <div className="glass rounded-3xl p-5 flex items-center gap-4 card-hover border-cyan-500/10 bg-cyan-500/3">
            <div className="h-12 w-12 rounded-2xl bg-cyan-500/10 flex items-center justify-center text-cyan-400">
              <FaCalendarCheck className="text-lg" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Attendance</p>
              <h3 className="text-xl font-bold mt-1">{stats.avgAttendance}%</h3>
            </div>
          </div>
        </div>

        {/* Dashboard Panels */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Recent Activity Logs */}
          <div className="lg:col-span-2 glass rounded-3xl p-6">
            <h2 className="text-lg font-bold text-white mb-6">Recent Activity Timeline</h2>
            {recentActivities.length === 0 ? (
              <p className="text-slate-500 text-sm italic">No records to report.</p>
            ) : (
              <div className="relative border-l border-white/10 pl-6 ml-2 space-y-6">
                {recentActivities.map((act, index) => {
                  let colorClass = "bg-cyan-500";
                  if (act.type === "order") colorClass = "bg-emerald-500";
                  if (act.type === "booking") colorClass = "bg-purple-500";

                  return (
                    <div key={index} className="relative">
                      {/* Timeline Dot */}
                      <span className={`absolute left-[-30px] top-1.5 h-3 w-3 rounded-full ${colorClass} shadow-md`}></span>
                      <div>
                        <div className="flex items-center justify-between gap-4">
                          <h4 className="font-semibold text-sm text-white">{act.title}</h4>
                          <span className="text-[10px] text-slate-500 font-medium">
                            {new Date(act.date).toLocaleDateString()} at {new Date(act.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{act.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Online Members Widget */}
          <div className="glass rounded-3xl p-6 flex flex-col h-[400px]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">Active Online ({activeUsersDetails.length})</h2>
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
              {activeUsersDetails.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center text-slate-500 text-xs italic">
                  No users currently online.
                </div>
              ) : (
                activeUsersDetails.map((u) => (
                  <div key={u.id} className="flex items-center gap-3 border-b border-white/5 pb-2">
                    {u.profile_image ? (
                      <img
                        src={u.profile_image}
                        alt={u.name}
                        className="h-8 w-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-300 text-xxs">
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white truncate">{u.name}</p>
                      <p className="text-[10px] text-slate-400 capitalize truncate">{u.role}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <SocketProvider>
      <DashboardClient />
    </SocketProvider>
  );
}
