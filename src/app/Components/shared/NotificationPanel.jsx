"use client";

import React, { useEffect, useState } from "react";
import { useSocket } from "@/app/Components/shared/SocketContext";
import { FaBell, FaCheckDouble } from "react-icons/fa";

export default function NotificationPanel() {
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch (err) {
      console.error("Fetch notifications failed:", err);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Listen to real-time incoming notification events from websocket
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notif) => {
      // Prepend to active alerts list
      setNotifications((prev) => [
        {
          id: Date.now(),
          type: notif.type,
          content: notif.content,
          is_read: false,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    };

    socket.on("new_notification", handleNewNotification);

    return () => {
      socket.off("new_notification", handleNewNotification);
    };
  }, [socket]);

  const markAllAsRead = async () => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const markSingleAsRead = async (id) => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 border border-transparent transition relative"
        title="Notifications"
      >
        <FaBell className="text-base" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 h-4 w-4 bg-red-500 text-slate-950 font-bold text-[9px] rounded-full flex items-center justify-center border-2 border-[#0a0a0f] animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2.5 w-72 glass bg-slate-950 border border-white/10 rounded-2xl shadow-2xl p-4 z-50 animate-scale-in text-white">
            <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2">
              <h3 className="font-bold text-sm">Alert Notifications</h3>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xxs text-cyan-400 hover:underline flex items-center gap-1 font-semibold"
                >
                  <FaCheckDouble /> Read All
                </button>
              )}
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {notifications.length === 0 ? (
                <p className="text-center text-slate-500 text-xs italic py-6">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => !n.is_read && markSingleAsRead(n.id)}
                    className={`p-2.5 rounded-xl border transition text-left cursor-pointer ${
                      n.is_read
                        ? "bg-slate-900/10 border-white/5 text-slate-400"
                        : "bg-cyan-500/5 border-cyan-500/20 text-white font-medium"
                    }`}
                  >
                    <p className="text-xs leading-normal">{n.content}</p>
                    <span className="text-[9px] text-slate-500 block mt-1">
                      {new Date(n.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
