import pool from "@/lib/db";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

function getUser(req) {
  const token = req.cookies.get("token")?.value;
  if (!token) return null;

  try {
    return jwt.verify(token, process.env.JWT_SECRET || "secret");
  } catch (err) {
    return null;
  }
}

// GET lists: search, list, requests, blocked
export async function GET(req) {
  try {
    const user = getUser(req);
    if (!user) {
      return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action") || "list";

    // 1. Search users to add as friends
    if (action === "search") {
      const q = searchParams.get("q") || "";
      if (!q.trim()) {
        return NextResponse.json({ users: [] });
      }

      // Search users excluding oneself
      // Also get friendship status if any exists
      const searchRes = await pool.query(
        `SELECT u.id, u.name, u.email, u.profile_image, 
                f.status AS friendship_status, f.user_id AS request_sender
         FROM users u
         LEFT JOIN friends f ON 
           (f.user_id = $1 AND f.friend_id = u.id) OR (f.user_id = u.id AND f.friend_id = $1)
         WHERE u.id != $1 
           AND u.status = 'active'
           AND (u.name ILIKE $2 OR u.email ILIKE $2)
         LIMIT 20`,
        [user.id, `%${q}%`]
      );

      return NextResponse.json({ users: searchRes.rows });
    }

    // 2. Get accepted friends
    if (action === "list") {
      const friendsRes = await pool.query(
        `SELECT u.id, u.name, u.email, u.profile_image, u.status
         FROM users u
         JOIN friends f ON 
           (f.user_id = $1 AND f.friend_id = u.id AND f.status = 'accepted') OR
           (f.user_id = u.id AND f.friend_id = $1 AND f.status = 'accepted')
         WHERE u.status = 'active'`,
        [user.id]
      );
      return NextResponse.json({ friends: friendsRes.rows });
    }

    // 3. Get pending requests (both incoming and outgoing)
    if (action === "requests") {
      const incomingRes = await pool.query(
        `SELECT f.id AS friendship_id, u.id AS user_id, u.name, u.email, u.profile_image, f.created_at
         FROM users u
         JOIN friends f ON f.user_id = u.id AND f.friend_id = $1 AND f.status = 'pending'`,
        [user.id]
      );

      const outgoingRes = await pool.query(
        `SELECT f.id AS friendship_id, u.id AS user_id, u.name, u.email, u.profile_image, f.created_at
         FROM users u
         JOIN friends f ON f.friend_id = u.id AND f.user_id = $1 AND f.status = 'pending'`,
        [user.id]
      );

      return NextResponse.json({
        incoming: incomingRes.rows,
        outgoing: outgoingRes.rows,
      });
    }

    // 4. Get blocked users
    if (action === "blocked") {
      const blockedRes = await pool.query(
        `SELECT u.id, u.name, u.email, u.profile_image
         FROM users u
         JOIN friends f ON f.friend_id = u.id AND f.user_id = $1 AND f.status = 'blocked'`,
        [user.id]
      );
      return NextResponse.json({ blocked: blockedRes.rows });
    }

    return NextResponse.json({ message: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("GET /api/friends error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

// POST: send friend request
export async function POST(req) {
  try {
    const user = getUser(req);
    if (!user) {
      return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
    }

    const { friendId } = await req.json();
    if (!friendId || Number(friendId) === user.id) {
      return NextResponse.json({ message: "Invalid user ID" }, { status: 400 });
    }

    // Check if a relationship already exists
    const checkRes = await pool.query(
      `SELECT * FROM friends 
       WHERE (user_id = $1 AND friend_id = $2) OR (user_id = $2 AND friend_id = $1)`,
      [user.id, friendId]
    );

    if (checkRes.rows.length > 0) {
      const rel = checkRes.rows[0];
      if (rel.status === "accepted") {
        return NextResponse.json({ message: "You are already friends" }, { status: 400 });
      } else if (rel.status === "blocked") {
        return NextResponse.json({ message: "This user is blocked" }, { status: 400 });
      } else if (rel.status === "pending") {
        return NextResponse.json({ message: "Friend request is already pending" }, { status: 400 });
      }
    }

    // Insert new request
    await pool.query(
      "INSERT INTO friends (user_id, friend_id, status) VALUES ($1, $2, 'pending')",
      [user.id, friendId]
    );

    // Create a real-time notification record in the DB
    await pool.query(
      `INSERT INTO notifications (user_id, type, content) 
       VALUES ($1, 'friend_request', $2)`,
      [friendId, `${user.email} sent you a friend request.`]
    );

    return NextResponse.json({ message: "Friend request sent successfully" });
  } catch (err) {
    console.error("POST /api/friends error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

// PUT: accept, reject, block, cancel request
export async function PUT(req) {
  try {
    const user = getUser(req);
    if (!user) {
      return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
    }

    const { friendId, status } = await req.json();
    const allowed = ["accepted", "rejected", "blocked"];
    if (!friendId || !allowed.includes(status)) {
      return NextResponse.json({ message: "Invalid parameters" }, { status: 400 });
    }

    // Check relationship
    const checkRes = await pool.query(
      `SELECT * FROM friends 
       WHERE (user_id = $1 AND friend_id = $2) OR (user_id = $2 AND friend_id = $1)`,
      [user.id, friendId]
    );

    if (checkRes.rows.length === 0) {
      // If blocking, we can create the relationship directly
      if (status === "blocked") {
        await pool.query(
          "INSERT INTO friends (user_id, friend_id, status) VALUES ($1, $2, 'blocked')",
          [user.id, friendId]
        );
        return NextResponse.json({ message: "User blocked successfully" });
      }
      return NextResponse.json({ message: "No relationship found" }, { status: 404 });
    }

    const rel = checkRes.rows[0];

    if (status === "accepted") {
      // Must be pending and incoming
      if (rel.status !== "pending" || rel.friend_id !== user.id) {
        return NextResponse.json({ message: "Cannot accept this request" }, { status: 400 });
      }
      await pool.query(
        "UPDATE friends SET status = 'accepted', updated_at = CURRENT_TIMESTAMP WHERE id = $1",
        [rel.id]
      );
      return NextResponse.json({ message: "Friend request accepted" });
    }

    if (status === "rejected") {
      // Must be pending and incoming
      if (rel.status !== "pending" || rel.friend_id !== user.id) {
        return NextResponse.json({ message: "Cannot reject this request" }, { status: 400 });
      }
      await pool.query("DELETE FROM friends WHERE id = $1", [rel.id]);
      return NextResponse.json({ message: "Friend request rejected" });
    }

    if (status === "blocked") {
      // Either person can block. The user_id is the blocker, friend_id is the blocked.
      await pool.query(
        "UPDATE friends SET user_id = $1, friend_id = $2, status = 'blocked', updated_at = CURRENT_TIMESTAMP WHERE id = $3",
        [user.id, friendId, rel.id]
      );
      return NextResponse.json({ message: "User blocked successfully" });
    }

    return NextResponse.json({ message: "Invalid request" }, { status: 400 });
  } catch (err) {
    console.error("PUT /api/friends error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

// DELETE: remove friend, cancel request, unblock
export async function DELETE(req) {
  try {
    const user = getUser(req);
    if (!user) {
      return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const friendId = searchParams.get("friendId");

    if (!friendId) {
      return NextResponse.json({ message: "Friend ID is required" }, { status: 400 });
    }

    // Find and delete the relationship
    const deleteRes = await pool.query(
      `DELETE FROM friends 
       WHERE ((user_id = $1 AND friend_id = $2) OR (user_id = $2 AND friend_id = $1))
       RETURNING *`,
      [user.id, friendId]
    );

    if (deleteRes.rowCount === 0) {
      return NextResponse.json({ message: "No relationship found to delete" }, { status: 404 });
    }

    return NextResponse.json({ message: "Relationship removed successfully" });
  } catch (err) {
    console.error("DELETE /api/friends error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}
