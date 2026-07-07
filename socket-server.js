const http = require("http");
const { Server } = require("socket.io");
const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

// Load .env.local manually for PG connection
const envPath = path.join(__dirname, ".env.local");
let dbUrl = "postgresql://postgres:123@localhost:5432/scout_team";

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  const match = envContent.match(/^DB_URL=(.+)$/m);
  if (match && match[1]) {
    dbUrl = match[1].trim();
  }
}

const pool = new Pool({
  connectionString: dbUrl,
});

const server = http.createServer();
const io = new Server(server, {
  cors: {
    origin: "*", // Adjust in production
    methods: ["GET", "POST"],
  },
});

// userId -> socketId
const onlineUsers = new Map();

io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  // User joins with their ID
  socket.on("join", ({ userId }) => {
    if (!userId) return;
    socket.userId = Number(userId);
    onlineUsers.set(Number(userId), socket.id);
    console.log(`User ${userId} registered with socket ${socket.id}`);

    // Broadcast updated online users
    io.emit("online_users", Array.from(onlineUsers.keys()));
  });

  // Typing Indicator
  socket.on("typing", ({ senderId, receiverId, isTyping }) => {
    const receiverSocketId = onlineUsers.get(Number(receiverId));
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("typing_status", { senderId, isTyping });
    }
  });

  // Direct Message
  socket.on("send_direct_message", async ({ senderId, receiverId, content, imageUrl, fileUrl, parentMessageId }) => {
    try {
      // 1. Save to Database
      const result = await pool.query(
        `INSERT INTO messages (sender_id, receiver_id, content, image_url, file_url, parent_message_id, is_delivered)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          Number(senderId),
          Number(receiverId),
          content || null,
          imageUrl || null,
          fileUrl || null,
          parentMessageId || null,
          onlineUsers.has(Number(receiverId)) // if online, marked as delivered
        ]
      );

      const savedMsg = result.rows[0];

      // Fetch sender name to attach to payload (optional/helpful)
      const senderRes = await pool.query("SELECT name, profile_image FROM users WHERE id = $1", [senderId]);
      const sender = senderRes.rows[0];
      const enrichedMsg = {
        ...savedMsg,
        sender_name: sender ? sender.name : "User",
        sender_image: sender ? sender.profile_image : null,
      };

      // 2. Emit to Sender
      socket.emit("receive_direct_message", enrichedMsg);

      // 3. Emit to Recipient (if online)
      const receiverSocketId = onlineUsers.get(Number(receiverId));
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("receive_direct_message", enrichedMsg);

        // Also push a real-time notification
        io.to(receiverSocketId).emit("new_notification", {
          type: "new_message",
          content: `New message from ${sender?.name || "User"}: ${content ? content.substring(0, 30) : "Media"}`,
        });
      }

      // Add to notification table in DB for recipient
      await pool.query(
        `INSERT INTO notifications (user_id, type, content) 
         VALUES ($1, 'new_message', $2)`,
        [receiverId, `New message from ${sender?.name || "User"}`]
      );

    } catch (err) {
      console.error("Error saving/sending direct message:", err);
      socket.emit("msg_error", { message: "Failed to send message" });
    }
  });

  // Group Message
  socket.on("send_group_message", async ({ senderId, groupId, content, imageUrl, fileUrl, parentMessageId }) => {
    try {
      // 1. Save Group Message to Database
      const result = await pool.query(
        `INSERT INTO messages (sender_id, group_id, content, image_url, file_url, parent_message_id, is_delivered)
         VALUES ($1, $2, $3, $4, $5, $6, TRUE)
         RETURNING *`,
        [Number(senderId), Number(groupId), content || null, imageUrl || null, fileUrl || null, parentMessageId || null]
      );

      const savedMsg = result.rows[0];

      // Fetch sender name
      const senderRes = await pool.query("SELECT name, profile_image FROM users WHERE id = $1", [senderId]);
      const sender = senderRes.rows[0];
      const enrichedMsg = {
        ...savedMsg,
        sender_name: sender ? sender.name : "User",
        sender_image: sender ? sender.profile_image : null,
      };

      // 2. Fetch Group Members
      const membersRes = await pool.query("SELECT user_id FROM group_members WHERE group_id = $1", [groupId]);
      
      // 3. Dispatch to all active members of the group
      membersRes.rows.forEach((member) => {
        const memberSocketId = onlineUsers.get(Number(member.user_id));
        if (memberSocketId) {
          io.to(memberSocketId).emit("receive_group_message", enrichedMsg);
        }
      });
    } catch (err) {
      console.error("Error saving/sending group message:", err);
      socket.emit("msg_error", { message: "Failed to send group message" });
    }
  });

  // Seen status receipt
  socket.on("mark_seen", async ({ messageIds, senderId, readerId }) => {
    try {
      if (!Array.isArray(messageIds) || messageIds.length === 0) return;

      // Update Database
      await pool.query(
        "UPDATE messages SET is_seen = TRUE WHERE id = ANY($1::int[])",
        [messageIds]
      );

      // Emit to sender of the messages (if online) to notify them
      const senderSocketId = onlineUsers.get(Number(senderId));
      if (senderSocketId) {
        io.to(senderSocketId).emit("messages_seen", { messageIds, readerId });
      }
    } catch (err) {
      console.error("Error marking messages as seen:", err);
    }
  });

  // Disconnect
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
    if (socket.userId) {
      onlineUsers.delete(socket.userId);
      // Broadcast updated online list
      io.emit("online_users", Array.from(onlineUsers.keys()));
    }
  });
});

const PORT = process.env.SOCKET_PORT || 3001;
server.listen(PORT, () => {
  console.log(`Websocket Socket.IO server running on port ${PORT}`);
});
