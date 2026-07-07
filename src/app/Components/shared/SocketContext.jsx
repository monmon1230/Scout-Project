"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingStatus, setTypingStatus] = useState({}); // senderId -> boolean
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    // 1. Fetch current user from /api/me to see if logged in
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/me");
        const data = await res.json();
        if (active && data && data.id) {
          setUserId(data.id);
        }
      } catch (err) {
        console.error("SocketProvider authentication check failed:", err);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!userId) return;

    // Connect to websocket server
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3001";
    const socketConn = io(socketUrl, {
      transports: ["websocket", "polling"],
    });

    setSocket(socketConn);

    socketConn.on("connect", () => {
      console.log("Connected to websocket server");
      // Register with the server
      socketConn.emit("join", { userId });
    });

    // Listen to online users list
    socketConn.on("online_users", (users) => {
      setOnlineUsers(users);
    });

    // Listen to typing status updates
    socketConn.on("typing_status", ({ senderId, isTyping }) => {
      setTypingStatus((prev) => ({
        ...prev,
        [senderId]: isTyping,
      }));
    });

    return () => {
      socketConn.disconnect();
    };
  }, [userId]);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers, typingStatus, currentUserId: userId }}>
      {children}
    </SocketContext.Provider>
  );
};
