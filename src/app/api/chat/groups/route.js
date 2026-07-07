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

// GET: list groups current user is part of
export async function GET(req) {
  try {
    const user = getUser(req);
    if (!user) return NextResponse.json({ message: "Not authenticated" }, { status: 401 });

    const groupsRes = await pool.query(
      `SELECT g.*, gm.role AS user_role
       FROM groups g
       JOIN group_members gm ON g.id = gm.group_id
       WHERE gm.user_id = $1
       ORDER BY g.id DESC`,
      [user.id]
    );

    return NextResponse.json({ groups: groupsRes.rows });
  } catch (err) {
    console.error("GET /api/chat/groups error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

// POST: create new group
export async function POST(req) {
  try {
    const user = getUser(req);
    if (!user) return NextResponse.json({ message: "Not authenticated" }, { status: 401 });

    const { name, imageUrl, memberIds } = await req.json(); // memberIds is an array of IDs
    if (!name || !name.trim()) {
      return NextResponse.json({ message: "Group name is required" }, { status: 400 });
    }

    // Begin Transaction
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // 1. Create Group
      const groupRes = await client.query(
        "INSERT INTO groups (name, image_url, created_by) VALUES ($1, $2, $3) RETURNING *",
        [name.trim(), imageUrl || null, user.id]
      );
      const group = groupRes.rows[0];

      // 2. Add Creator as owner member
      await client.query(
        "INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, 'owner')",
        [group.id, user.id]
      );

      // 3. Add other members
      if (Array.isArray(memberIds) && memberIds.length > 0) {
        for (const mId of memberIds) {
          if (Number(mId) === user.id) continue;
          await client.query(
            "INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, 'member') ON CONFLICT DO NOTHING",
            [group.id, mId]
          );
        }
      }

      await client.query("COMMIT");
      return NextResponse.json({ message: "Group created successfully", group }, { status: 201 });
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("POST /api/chat/groups error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

// PUT: change name/image, add member, remove member
export async function PUT(req) {
  try {
    const user = getUser(req);
    if (!user) return NextResponse.json({ message: "Not authenticated" }, { status: 401 });

    const { groupId, name, imageUrl, action, targetUserId } = await req.json();
    if (!groupId) return NextResponse.json({ message: "Group ID is required" }, { status: 400 });

    // Validate if current user is owner/admin in group to make updates
    const roleCheck = await pool.query(
      "SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2",
      [groupId, user.id]
    );

    if (roleCheck.rows.length === 0) {
      return NextResponse.json({ message: "Not a member of this group" }, { status: 403 });
    }

    const userRole = roleCheck.rows[0].role;

    // 1. General Update: Name & Image
    if (!action) {
      if (userRole !== "owner" && user.role !== "owner") {
        return NextResponse.json({ message: "Only group owners can update group details" }, { status: 403 });
      }

      const updates = [];
      const values = [];
      let counter = 1;

      if (name) {
        updates.push(`name = $${counter}`);
        values.push(name.trim());
        counter++;
      }
      if (imageUrl) {
        updates.push(`image_url = $${counter}`);
        values.push(imageUrl);
        counter++;
      }

      if (updates.length === 0) {
        return NextResponse.json({ message: "No fields to update" }, { status: 400 });
      }

      values.push(groupId);
      const query = `UPDATE groups SET ${updates.join(", ")} WHERE id = $${counter} RETURNING *`;
      const result = await pool.query(query, values);

      return NextResponse.json({ message: "Group details updated", group: result.rows[0] });
    }

    // 2. Add Member
    if (action === "add_member") {
      if (userRole !== "owner" && user.role !== "owner") {
        return NextResponse.json({ message: "Only group owners can add members" }, { status: 403 });
      }
      await pool.query(
        "INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, 'member') ON CONFLICT DO NOTHING",
        [groupId, targetUserId]
      );
      return NextResponse.json({ message: "Member added successfully" });
    }

    // 3. Remove Member
    if (action === "remove_member") {
      if (userRole !== "owner" && user.role !== "owner") {
        return NextResponse.json({ message: "Only group owners can remove members" }, { status: 403 });
      }
      if (Number(targetUserId) === user.id) {
        return NextResponse.json({ message: "Cannot remove yourself. Use leave instead." }, { status: 400 });
      }
      await pool.query("DELETE FROM group_members WHERE group_id = $1 AND user_id = $2", [groupId, targetUserId]);
      return NextResponse.json({ message: "Member removed successfully" });
    }

    return NextResponse.json({ message: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("PUT /api/chat/groups error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

// DELETE: leave or delete group
export async function DELETE(req) {
  try {
    const user = getUser(req);
    if (!user) return NextResponse.json({ message: "Not authenticated" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const groupId = searchParams.get("groupId");
    const leaveOnly = searchParams.get("leave") === "true";

    if (!groupId) return NextResponse.json({ message: "Group ID is required" }, { status: 400 });

    const memberCheck = await pool.query(
      "SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2",
      [groupId, user.id]
    );

    if (memberCheck.rows.length === 0) {
      return NextResponse.json({ message: "Not a member of this group" }, { status: 403 });
    }

    const userRole = memberCheck.rows[0].role;

    if (leaveOnly) {
      // User wants to leave the group
      if (userRole === "owner") {
        // If owner leaves, check if there are other members. If yes, assign another owner. If not, delete group.
        const otherMembers = await pool.query(
          "SELECT id, user_id FROM group_members WHERE group_id = $1 AND user_id != $2 ORDER BY joined_at ASC",
          [groupId, user.id]
        );

        if (otherMembers.rows.length > 0) {
          // Promote next member to owner
          await pool.query("UPDATE group_members SET role = 'owner' WHERE id = $1", [otherMembers.rows[0].id]);
        } else {
          // No other members, delete the group entirely
          await pool.query("DELETE FROM groups WHERE id = $1", [groupId]);
          return NextResponse.json({ message: "Left group, group deleted because no other members existed" });
        }
      }

      await pool.query("DELETE FROM group_members WHERE group_id = $1 AND user_id = $2", [groupId, user.id]);
      return NextResponse.json({ message: "Left group successfully" });
    } else {
      // Delete the group (only Owner of group can delete)
      if (userRole !== "owner" && user.role !== "owner") {
        return NextResponse.json({ message: "Only group owners can delete groups" }, { status: 403 });
      }

      await pool.query("DELETE FROM groups WHERE id = $1", [groupId]);
      return NextResponse.json({ message: "Group deleted successfully" });
    }
  } catch (err) {
    console.error("DELETE /api/chat/groups error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}
