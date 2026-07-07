"use client";

import React, { useEffect, useState, useMemo } from "react";
import NavBar from "@/app/Components/shared/NavBar";
import { FaUserShield, FaUserCheck, FaUserSlash, FaTrashAlt, FaSearch, FaFilter } from "react-icons/fa";

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  // Search & Filtering State
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Pagination State
  const [page, setPage] = useState(1);
  const [limit] = useState(8);

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch("/api/me", { credentials: "include" });
      if (res.ok) {
        const data = await res.ok ? await res.json() : null;
        setCurrentUser(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users", { credentials: "include" });
      if (!res.ok) {
        setUsers([]);
        return;
      }
      const data = await res.json();
      setUsers(data.users || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
    fetchUsers();
  }, []);

  const handleUpdate = async (id, role, status) => {
    try {
      setUpdatingId(id);
      const res = await fetch("/api/users", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, role, status }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Update failed");

      fetchUsers();
    } catch (err) {
      alert(err.message || "Error");
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to permanently delete this user account?")) return;
    try {
      setUpdatingId(id);
      const res = await fetch(`/api/users?id=${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Delete failed");

      fetchUsers();
    } catch (err) {
      alert(err.message || "Error");
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  // Client Side Filtering & Search
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase());
      
      const matchesRole = roleFilter === "all" || u.role === roleFilter;
      const matchesStatus = statusFilter === "all" || (u.status || "active") === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  // Pagination Slice
  const paginatedUsers = useMemo(() => {
    const start = (page - 1) * limit;
    return filteredUsers.slice(start, start + limit);
  }, [filteredUsers, page, limit]);

  const totalPages = Math.ceil(filteredUsers.length / limit) || 1;

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, statusFilter]);

  if (currentUser && currentUser.role !== "owner") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f] text-white">
        <div className="glass p-8 rounded-3xl text-center max-w-md">
          <h2 className="text-2xl font-bold text-red-400 mb-2">Access Denied</h2>
          <p className="text-slate-400">Only the website Owner can manage user accounts and system roles.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050816] bg-grid flex flex-col relative text-white pb-12">
      {/* Background Glows */}
      <div className="absolute top-10 left-1/4 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl -z-10 pointer-events-none" />
      <div className="absolute bottom-20 right-1/4 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl -z-10 pointer-events-none" />

      <NavBar user={currentUser} />

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 mt-24">
        {/* Header Block */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-gradient">
              System Accounts & Permissions
            </h1>
            <p className="text-slate-400 mt-1">
              Search, change user roles, suspend, or delete accounts across the Scout Management system.
            </p>
          </div>
        </div>

        {/* Filter Panel */}
        <div className="glass rounded-3xl p-6 mb-8 flex flex-col md:flex-row items-center gap-4 shadow-xl">
          {/* Search */}
          <div className="relative flex-1 w-full">
            <FaSearch className="absolute left-4 top-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search users by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-12"
            />
          </div>

          {/* Role Filter */}
          <div className="relative w-full md:w-48">
            <FaFilter className="absolute left-4 top-3.5 text-slate-400 text-xs" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="input-field pl-10 cursor-pointer appearance-none bg-slate-900"
            >
              <option value="all">All Roles</option>
              <option value="owner">Owner</option>
              <option value="admin">Admin</option>
              <option value="user">User</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="relative w-full md:w-48">
            <FaUserCheck className="absolute left-4 top-3.5 text-slate-400 text-xs" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field pl-10 cursor-pointer appearance-none bg-slate-900"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        {/* Users Table */}
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-cyan-400"></div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="glass rounded-3xl p-12 text-center">
            <p className="text-slate-400 text-lg">No accounts found matching the criteria.</p>
          </div>
        ) : (
          <div className="glass rounded-3xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950/60 border-b border-white/10 text-slate-300 font-semibold text-sm">
                    <th className="p-4 pl-6">Profile Details</th>
                    <th className="p-4">System Role</th>
                    <th className="p-4">Account Status</th>
                    <th className="p-4 text-right pr-6">Administrative Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedUsers.map((u) => {
                    const isSelf = currentUser && currentUser.id === u.id;
                    const status = u.status || "active";
                    return (
                      <tr
                        key={u.id}
                        className="border-b border-white/5 bg-slate-900/10 hover:bg-slate-900/40 transition duration-150"
                      >
                        {/* Profile Details */}
                        <td className="p-4 pl-6">
                          <div className="flex items-center gap-3">
                            {u.profile_image ? (
                              <img
                                src={u.profile_image}
                                alt={u.name}
                                className="h-10 w-10 rounded-full object-cover border border-white/15"
                              />
                            ) : (
                              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-cyan-500 to-sky-500 flex items-center justify-center font-bold text-slate-950 text-xs">
                                {u.name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <p className="font-semibold text-white">{u.name}</p>
                              <p className="text-xs text-slate-400">{u.email}</p>
                            </div>
                          </div>
                        </td>

                        {/* System Role */}
                        <td className="p-4">
                          <select
                            value={u.role}
                            disabled={isSelf || updatingId === u.id}
                            onChange={(e) => handleUpdate(u.id, e.target.value, status)}
                            className="bg-slate-950 border border-white/15 rounded-xl px-3 py-1.5 text-sm outline-none transition focus:border-cyan-400 disabled:opacity-50"
                          >
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                            <option value="owner">Owner</option>
                          </select>
                        </td>

                        {/* Account Status */}
                        <td className="p-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                              status === "active"
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : "bg-red-500/10 text-red-400 border border-red-500/20"
                            }`}
                          >
                            {status === "active" ? (
                              <>
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                Active
                              </>
                            ) : (
                              <>
                                <span className="h-1.5 w-1.5 rounded-full bg-red-400"></span>
                                Suspended
                              </>
                            )}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="p-4 text-right pr-6">
                          <div className="flex justify-end gap-2">
                            {/* Suspend/Activate Toggle */}
                            {status === "active" ? (
                              <button
                                onClick={() => handleUpdate(u.id, u.role, "suspended")}
                                disabled={isSelf || updatingId === u.id}
                                title="Suspend Account"
                                className="p-2 rounded-xl bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 hover:bg-yellow-500 hover:text-black transition disabled:opacity-50"
                              >
                                <FaUserSlash className="text-sm" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleUpdate(u.id, u.role, "active")}
                                disabled={isSelf || updatingId === u.id}
                                title="Activate Account"
                                className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 hover:bg-emerald-500 hover:text-slate-950 transition disabled:opacity-50"
                              >
                                <FaUserCheck className="text-sm" />
                              </button>
                            )}

                            {/* Delete User */}
                            <button
                              onClick={() => handleDelete(u.id)}
                              disabled={isSelf || updatingId === u.id}
                              title="Delete Account Permanently"
                              className="p-2 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition disabled:opacity-50"
                            >
                              <FaTrashAlt className="text-sm" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between p-4 bg-slate-950/40 border-t border-white/10">
                <p className="text-sm text-slate-400">
                  Showing Page {page} of {totalPages} ({filteredUsers.length} total users)
                </p>
                <div className="flex gap-2">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(p - 1, 1))}
                    className="px-3 py-1.5 rounded-xl border border-white/15 bg-white/5 text-sm hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                    className="px-3 py-1.5 rounded-xl border border-white/15 bg-white/5 text-sm hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
