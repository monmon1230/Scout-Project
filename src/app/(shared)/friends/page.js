"use client";

import React, { useEffect, useState } from "react";
import NavBar from "@/app/Components/shared/NavBar";
import { FaUserPlus, FaUserMinus, FaUserTimes, FaBan, FaCheck, FaComments, FaSearch } from "react-icons/fa";
import { useRouter } from "next/navigation";

export default function FriendsPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState("friends"); // friends, requests, search, blocked

  // Lists
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [blocked, setBlocked] = useState([]);

  // Search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // General Loading
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch("/api/me", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data);
      } else {
        router.push("/login");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchFriendsData = async () => {
    setLoading(true);
    try {
      // Fetch active friends
      const resFriends = await fetch("/api/friends?action=list");
      const dataFriends = await resFriends.json();
      setFriends(dataFriends.friends || []);

      // Fetch requests
      const resReqs = await fetch("/api/friends?action=requests");
      const dataReqs = await resReqs.json();
      setIncoming(dataReqs.incoming || []);
      setOutgoing(dataReqs.outgoing || []);

      // Fetch blocked
      const resBlocked = await fetch("/api/friends?action=blocked");
      const dataBlocked = await resBlocked.json();
      setBlocked(dataBlocked.blocked || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
    fetchFriendsData();
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearchLoading(true);
    try {
      const res = await fetch(`/api/friends?action=search&q=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      setSearchResults(data.users || []);
    } catch (err) {
      console.error(err);
    } finally {
      setSearchLoading(false);
    }
  };

  const executeAction = async (friendId, method, body, successMsg) => {
    try {
      const res = await fetch(`/api/friends${method === "DELETE" ? `?friendId=${friendId}` : ""}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: method !== "DELETE" ? JSON.stringify(body) : undefined,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Action failed");

      fetchFriendsData();
      // If we are currently searching, re-run the search to update search status
      if (searchQuery.trim()) {
        const resSearch = await fetch(`/api/friends?action=search&q=${encodeURIComponent(searchQuery)}`);
        const dataSearch = await resSearch.json();
        setSearchResults(dataSearch.users || []);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const sendRequest = (friendId) => executeAction(friendId, "POST", { friendId });
  const acceptRequest = (friendId) => executeAction(friendId, "PUT", { friendId, status: "accepted" });
  const rejectRequest = (friendId) => executeAction(friendId, "PUT", { friendId, status: "rejected" });
  const cancelRequest = (friendId) => executeAction(friendId, "DELETE");
  const removeFriend = (friendId) => {
    if (confirm("Are you sure you want to remove this friend?")) {
      executeAction(friendId, "DELETE");
    }
  };
  const blockUser = (friendId) => {
    if (confirm("Are you sure you want to block this user?")) {
      executeAction(friendId, "PUT", { friendId, status: "blocked" });
    }
  };
  const unblockUser = (friendId) => executeAction(friendId, "DELETE");

  return (
    <div className="min-h-screen bg-[#050816] bg-grid flex flex-col text-white pb-12">
      {/* Glow Effects */}
      <div className="absolute top-10 left-1/3 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl -z-10 pointer-events-none" />
      <div className="absolute bottom-10 right-10 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl -z-10 pointer-events-none" />

      <NavBar user={currentUser} />

      <div className="flex-1 max-w-4xl w-full mx-auto px-4 mt-24">
        {/* Title Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-gradient">Scout Friends System</h1>
          <p className="text-slate-400 mt-1">Connect, chat, and coordinate scouting activities with other members.</p>
        </div>

        {/* Tab Buttons */}
        <div className="flex border-b border-white/10 mb-6 gap-2">
          <button
            onClick={() => setActiveTab("friends")}
            className={`pb-3 px-2 font-semibold text-sm transition relative ${
              activeTab === "friends" ? "text-cyan-400" : "text-slate-400 hover:text-white"
            }`}
          >
            My Friends ({friends.length})
            {activeTab === "friends" && <span className="absolute bottom-0 left-0 w-full h-[2px] bg-cyan-400"></span>}
          </button>
          <button
            onClick={() => setActiveTab("requests")}
            className={`pb-3 px-2 font-semibold text-sm transition relative ${
              activeTab === "requests" ? "text-cyan-400" : "text-slate-400 hover:text-white"
            }`}
          >
            Requests ({incoming.length + outgoing.length})
            {incoming.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-cyan-500 text-slate-950 font-bold text-xxs">
                {incoming.length}
              </span>
            )}
            {activeTab === "requests" && <span className="absolute bottom-0 left-0 w-full h-[2px] bg-cyan-400"></span>}
          </button>
          <button
            onClick={() => setActiveTab("search")}
            className={`pb-3 px-2 font-semibold text-sm transition relative ${
              activeTab === "search" ? "text-cyan-400" : "text-slate-400 hover:text-white"
            }`}
          >
            Find Friends
            {activeTab === "search" && <span className="absolute bottom-0 left-0 w-full h-[2px] bg-cyan-400"></span>}
          </button>
          <button
            onClick={() => setActiveTab("blocked")}
            className={`pb-3 px-2 font-semibold text-sm transition relative ${
              activeTab === "blocked" ? "text-cyan-400" : "text-slate-400 hover:text-white"
            }`}
          >
            Blocked ({blocked.length})
            {activeTab === "blocked" && <span className="absolute bottom-0 left-0 w-full h-[2px] bg-cyan-400"></span>}
          </button>
        </div>

        {/* Tab Contents */}
        {loading && activeTab !== "search" ? (
          <div className="flex justify-center items-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyan-400"></div>
          </div>
        ) : (
          <div>
            {/* 1. Active Friends */}
            {activeTab === "friends" && (
              <div className="space-y-4">
                {friends.length === 0 ? (
                  <div className="glass rounded-3xl p-12 text-center text-slate-400">
                    You haven't added any friends yet. Switch to "Find Friends" to start connecting!
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {friends.map((f) => (
                      <div key={f.id} className="glass rounded-3xl p-5 flex items-center justify-between card-hover">
                        <div className="flex items-center gap-3">
                          {f.profile_image ? (
                            <img
                              src={f.profile_image}
                              alt={f.name}
                              className="h-12 w-12 rounded-full object-cover border border-white/10"
                            />
                          ) : (
                            <div className="h-12 w-12 rounded-full bg-gradient-to-br from-cyan-500 to-sky-500 flex items-center justify-center font-bold text-slate-950">
                              {f.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <h3 className="font-semibold text-white">{f.name}</h3>
                            <p className="text-xs text-slate-400">{f.email}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => router.push(`/chat?u=${f.id}`)}
                            title="Chat"
                            className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 hover:bg-cyan-500 hover:text-slate-950 transition"
                          >
                            <FaComments className="text-sm" />
                          </button>
                          <button
                            onClick={() => blockUser(f.id)}
                            title="Block User"
                            className="p-2.5 rounded-xl bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 hover:bg-yellow-500 hover:text-slate-950 transition"
                          >
                            <FaBan className="text-sm" />
                          </button>
                          <button
                            onClick={() => removeFriend(f.id)}
                            title="Remove Friend"
                            className="p-2.5 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition"
                          >
                            <FaUserMinus className="text-sm" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 2. Requests (Received & Sent) */}
            {activeTab === "requests" && (
              <div className="space-y-8">
                {/* Received Requests */}
                <div>
                  <h2 className="text-lg font-semibold mb-4 text-cyan-300">Incoming Friend Requests</h2>
                  {incoming.length === 0 ? (
                    <p className="text-slate-500 text-sm italic">No pending incoming requests.</p>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {incoming.map((req) => (
                        <div key={req.user_id} className="glass rounded-3xl p-5 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {req.profile_image ? (
                              <img
                                src={req.profile_image}
                                alt={req.name}
                                className="h-12 w-12 rounded-full object-cover border border-white/10"
                              />
                            ) : (
                              <div className="h-12 w-12 rounded-full bg-gradient-to-br from-cyan-500 to-sky-500 flex items-center justify-center font-bold text-slate-950">
                                {req.name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <h3 className="font-semibold text-white">{req.name}</h3>
                              <p className="text-xs text-slate-400">{req.email}</p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => acceptRequest(req.user_id)}
                              title="Accept Request"
                              className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500 hover:text-slate-950 transition"
                            >
                              <FaCheck className="text-sm" />
                            </button>
                            <button
                              onClick={() => rejectRequest(req.user_id)}
                              title="Reject Request"
                              className="p-2.5 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition"
                            >
                              <FaUserTimes className="text-sm" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Sent Requests */}
                <div>
                  <h2 className="text-lg font-semibold mb-4 text-cyan-300">Outgoing Requests Sent</h2>
                  {outgoing.length === 0 ? (
                    <p className="text-slate-500 text-sm italic">No pending sent requests.</p>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {outgoing.map((req) => (
                        <div key={req.user_id} className="glass rounded-3xl p-5 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {req.profile_image ? (
                              <img
                                src={req.profile_image}
                                alt={req.name}
                                className="h-12 w-12 rounded-full object-cover border border-white/10"
                              />
                            ) : (
                              <div className="h-12 w-12 rounded-full bg-gradient-to-br from-cyan-500 to-sky-500 flex items-center justify-center font-bold text-slate-950">
                                {req.name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <h3 className="font-semibold text-white">{req.name}</h3>
                              <p className="text-xs text-slate-400">{req.email}</p>
                            </div>
                          </div>
                          <div>
                            <button
                              onClick={() => cancelRequest(req.user_id)}
                              title="Cancel Request"
                              className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs border border-white/10 hover:bg-red-500 hover:text-white transition"
                            >
                              Cancel Request
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 3. Find Friends / Search */}
            {activeTab === "search" && (
              <div className="space-y-6">
                {/* Search Bar */}
                <form onSubmit={handleSearch} className="flex gap-3">
                  <div className="relative flex-1">
                    <FaSearch className="absolute left-4 top-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Type name or email to search users..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="input-field pl-12"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-2xl bg-cyan-500 text-slate-950 font-bold hover:brightness-110 transition"
                  >
                    Search
                  </button>
                </form>

                {searchLoading ? (
                  <div className="flex justify-center items-center h-32">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyan-400"></div>
                  </div>
                ) : searchResults.length === 0 ? (
                  searchQuery.trim() && (
                    <div className="glass rounded-3xl p-12 text-center text-slate-400">
                      No users found. Try another query.
                    </div>
                  )
                ) : (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {searchResults.map((sr) => {
                      return (
                        <div key={sr.id} className="glass rounded-3xl p-5 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {sr.profile_image ? (
                              <img
                                src={sr.profile_image}
                                alt={sr.name}
                                className="h-12 w-12 rounded-full object-cover border border-white/10"
                              />
                            ) : (
                              <div className="h-12 w-12 rounded-full bg-gradient-to-br from-cyan-500 to-sky-500 flex items-center justify-center font-bold text-slate-950">
                                {sr.name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <h3 className="font-semibold text-white">{sr.name}</h3>
                              <p className="text-xs text-slate-400">{sr.email}</p>
                            </div>
                          </div>

                          <div>
                            {/* Determine Action Button based on friendship status */}
                            {!sr.friendship_status ? (
                              <button
                                onClick={() => sendRequest(sr.id)}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-bold hover:brightness-110 transition"
                              >
                                <FaUserPlus /> Add Friend
                              </button>
                            ) : sr.friendship_status === "accepted" ? (
                              <span className="text-xs text-emerald-400 font-semibold">Friends</span>
                            ) : sr.friendship_status === "blocked" ? (
                              <span className="text-xs text-red-400 font-semibold">Blocked</span>
                            ) : sr.friendship_status === "pending" && sr.request_sender === currentUser.id ? (
                              <span className="text-xs text-slate-400">Request Sent</span>
                            ) : (
                              <button
                                onClick={() => acceptRequest(sr.id)}
                                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold hover:brightness-110 transition"
                              >
                                Accept Request
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 4. Blocked Users List */}
            {activeTab === "blocked" && (
              <div className="space-y-4">
                {blocked.length === 0 ? (
                  <div className="glass rounded-3xl p-12 text-center text-slate-400">
                    Your block list is empty.
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {blocked.map((b) => (
                      <div key={b.id} className="glass rounded-3xl p-5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {b.profile_image ? (
                            <img
                              src={b.profile_image}
                              alt={b.name}
                              className="h-12 w-12 rounded-full object-cover border border-white/10"
                            />
                          ) : (
                            <div className="h-12 w-12 rounded-full bg-gradient-to-br from-cyan-500 to-sky-500 flex items-center justify-center font-bold text-slate-950">
                              {b.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <h3 className="font-semibold text-white">{b.name}</h3>
                            <p className="text-xs text-slate-400">{b.email}</p>
                          </div>
                        </div>
                        <div>
                          <button
                            onClick={() => unblockUser(b.id)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs border border-white/10 hover:bg-emerald-500 hover:text-slate-950 transition"
                          >
                            Unblock
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
