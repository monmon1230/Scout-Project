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

export async function GET(req) {
  try {
    const user = getUser(req);
    if (!user) return NextResponse.json({ message: "Not authenticated" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action") || "members";

    // 1. Owner & Admin Views
    if (["owner", "admin"].includes(user.role?.toLowerCase())) {
      // List/Search members
      if (action === "members") {
        const q = searchParams.get("q") || "";
        const query = `
          SELECT m.*, 
            COUNT(r.id) AS total_attendance,
            MAX(r.check_in_time) AS last_attendance_date
          FROM attendance_members m
          LEFT JOIN attendance_records r ON m.id = r.member_id AND r.status = 'present'
          WHERE m.full_name ILIKE $1 OR m.church_service ILIKE $1 OR m.team ILIKE $1
          GROUP BY m.id
          ORDER BY m.full_name ASC
        `;
        const result = await pool.query(query, [`%${q}%`]);
        return NextResponse.json({ members: result.rows });
      }

      // List all events
      if (action === "events") {
        const result = await pool.query("SELECT * FROM attendance_events ORDER BY event_date DESC, id DESC");
        return NextResponse.json({ events: result.rows });
      }

      // Get records for a specific event
      if (action === "event_records") {
        const eventId = searchParams.get("eventId");
        if (!eventId) return NextResponse.json({ message: "Event ID is required" }, { status: 400 });

        const result = await pool.query(
          `SELECT m.id AS member_id, m.full_name, r.status, r.check_in_time, r.check_out_time
           FROM attendance_members m
           LEFT JOIN attendance_records r ON m.id = r.member_id AND r.event_id = $1`,
          [eventId]
        );
        return NextResponse.json({ records: result.rows });
      }

      // Reports
      if (action === "reports") {
        // Monthly reports
        const monthlyRes = await pool.query(`
          SELECT 
            TO_CHAR(e.event_date, 'YYYY-MM') AS month,
            COUNT(DISTINCT e.id) AS total_events,
            COUNT(r.id) FILTER (WHERE r.status = 'present') AS present_count,
            COUNT(r.id) AS total_records,
            ROUND(
              (COUNT(r.id) FILTER (WHERE r.status = 'present')::numeric / NULLIF(COUNT(r.id), 0)) * 100, 
              1
            ) AS attendance_percentage
          FROM attendance_events e
          LEFT JOIN attendance_records r ON e.id = r.event_id
          GROUP BY TO_CHAR(e.event_date, 'YYYY-MM')
          ORDER BY month DESC
        `);

        // Yearly reports
        const yearlyRes = await pool.query(`
          SELECT 
            TO_CHAR(e.event_date, 'YYYY') AS year,
            COUNT(DISTINCT e.id) AS total_events,
            COUNT(r.id) FILTER (WHERE r.status = 'present') AS present_count,
            COUNT(r.id) AS total_records,
            ROUND(
              (COUNT(r.id) FILTER (WHERE r.status = 'present')::numeric / NULLIF(COUNT(r.id), 0)) * 100, 
              1
            ) AS attendance_percentage
          FROM attendance_events e
          LEFT JOIN attendance_records r ON e.id = r.event_id
          GROUP BY TO_CHAR(e.event_date, 'YYYY')
          ORDER BY year DESC
        `);

        return NextResponse.json({
          monthly: monthlyRes.rows,
          yearly: yearlyRes.rows,
        });
      }
    }

    // 2. Normal User View - Can only view their own attendance history
    if (action === "my_history") {
      // Find the member linked to this authenticated user account
      const memberRes = await pool.query("SELECT id FROM attendance_members WHERE user_id = $1", [user.id]);
      if (memberRes.rows.length === 0) {
        return NextResponse.json({ history: [], message: "No attendance profile linked to your user account." });
      }

      const memberId = memberRes.rows[0].id;
      const historyRes = await pool.query(
        `SELECT e.title, e.event_date, e.type, r.status, r.check_in_time, r.check_out_time
         FROM attendance_records r
         JOIN attendance_events e ON r.event_id = e.id
         WHERE r.member_id = $1
         ORDER BY e.event_date DESC`,
        [memberId]
      );

      return NextResponse.json({ history: historyRes.rows });
    }

    return NextResponse.json({ message: "Forbidden or Invalid action" }, { status: 403 });
  } catch (err) {
    console.error("GET /api/attendance error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const user = getUser(req);
    if (!user || !["owner", "admin"].includes(user.role?.toLowerCase())) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");

    // 1. Create a member profile
    if (action === "member") {
      const { full_name, phone_number, church_service, team, notes, user_id } = await req.json();
      if (!full_name) return NextResponse.json({ message: "Full name is required" }, { status: 400 });

      const result = await pool.query(
        `INSERT INTO attendance_members (full_name, phone_number, church_service, team, notes, user_id)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [full_name, phone_number || null, church_service || null, team || null, notes || null, user_id || null]
      );
      return NextResponse.json({ message: "Member created successfully", member: result.rows[0] });
    }

    // 2. Create an event
    if (action === "event") {
      const { title, event_date, type } = await req.json();
      if (!title || !event_date) {
        return NextResponse.json({ message: "Title and Event Date are required" }, { status: 400 });
      }

      const result = await pool.query(
        `INSERT INTO attendance_events (title, event_date, type, created_by)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [title, event_date, type || "Service", user.id]
      );
      return NextResponse.json({ message: "Event created successfully", event: result.rows[0] });
    }

    // 3. Check-in Checklist submit
    if (action === "record") {
      const { eventId, records } = await req.json(); // records: [{ memberId, status, checkIn, checkOut }]
      if (!eventId || !Array.isArray(records)) {
        return NextResponse.json({ message: "Invalid parameters" }, { status: 400 });
      }

      const client = await pool.connect();
      try {
        await client.query("BEGIN");

        for (const rec of records) {
          const checkIn = rec.status === "present" ? (rec.checkIn || new Date()) : null;
          const checkOut = rec.status === "present" ? (rec.checkOut || null) : null;

          await client.query(
            `INSERT INTO attendance_records (event_id, member_id, status, check_in_time, check_out_time)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (event_id, member_id) 
             DO UPDATE SET status = $3, check_in_time = $4, check_out_time = $5`,
            [eventId, rec.memberId, rec.status, checkIn, checkOut]
          );
        }

        await client.query("COMMIT");
        return NextResponse.json({ message: "Attendance records submitted successfully" });
      } catch (txErr) {
        await client.query("ROLLBACK");
        throw txErr;
      } finally {
        client.release();
      }
    }

    return NextResponse.json({ message: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/attendance error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const user = getUser(req);
    if (!user || !["owner", "admin"].includes(user.role?.toLowerCase())) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const { id, full_name, phone_number, church_service, team, notes, user_id } = await req.json();

    if (!id) return NextResponse.json({ message: "Member ID is required" }, { status: 400 });

    const result = await pool.query(
      `UPDATE attendance_members 
       SET full_name = $1, phone_number = $2, church_service = $3, team = $4, notes = $5, user_id = $6
       WHERE id = $7 RETURNING *`,
      [full_name, phone_number, church_service, team, notes, user_id || null, id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ message: "Member not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Member profile updated successfully", member: result.rows[0] });
  } catch (err) {
    console.error("PUT /api/attendance error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const user = getUser(req);
    if (!user || !["owner", "admin"].includes(user.role?.toLowerCase())) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ message: "ID is required" }, { status: 400 });

    if (action === "member") {
      await pool.query("DELETE FROM attendance_members WHERE id = $1", [id]);
      return NextResponse.json({ message: "Member deleted successfully" });
    }

    if (action === "event") {
      await pool.query("DELETE FROM attendance_events WHERE id = $1", [id]);
      return NextResponse.json({ message: "Event deleted successfully" });
    }

    return NextResponse.json({ message: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("DELETE /api/attendance error:", err);
    return NextResponse.json({ message: "Server Error" }, { status: 500 });
  }
}
