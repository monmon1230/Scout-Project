import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import pool from "@/lib/db";

// ==================== [ CREATE TASK ] ====================
export async function POST(req) {
  try {
    const { title, description, assignedTo } = await req.json();

    if (!title || !description || !assignedTo) {
      return NextResponse.json(
        { message: "Title, description and assigned user are required" },
        { status: 400 }
      );
    }

    const token = (await cookies()).get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin" && decoded.role !== "owner") {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    // Using a Database Transaction for safety
    const client = await pool.connect();
    
    try {
      await client.query("BEGIN");

      // 1. Insert the main task record
      const taskResult = await client.query(
        `INSERT INTO tasks (title, description, created_by)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [title, description, decoded.id]
      );
      const task = taskResult.rows[0];

      // 2. Determine target users
      let userIds = [];
      if (assignedTo === "all") {
        const usersResult = await client.query(
          `SELECT id FROM users WHERE role = 'user'`
        );
        userIds = usersResult.rows.map((u) => u.id);
      } else {
        userIds = [parseInt(assignedTo)];
      }

      // 3. Map users to the task in task_user_status table
      if (userIds.length > 0) {
        for (const uId of userIds) {
          await client.query(
            `INSERT INTO task_user_status (task_id, user_id, is_viewed, is_completed)
             VALUES ($1, $2, FALSE, FALSE)
             ON CONFLICT (task_id, user_id) DO NOTHING`,
            [task.id, uId]
          );
        }
      }

      await client.query("COMMIT");

      return NextResponse.json(
        { message: "Task created successfully", task },
        { status: 201 }
      );

    } catch (txError) {
      await client.query("ROLLBACK");
      throw txError;
    } finally {
      client.release();
    }

  } catch (error) {
    console.log("CREATE TASK ERROR:", error);
    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}

// ==================== [ GET ALL TASKS WITH STATS ] ====================
export async function GET() {
  try {
    const token = (await cookies()).get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    let result;

    // ================= USER =================
    if (decoded.role === "user") {
      result = await pool.query(
        `
        SELECT 
          t.id,
          t.title,
          t.description,
          t.created_at,
          tus.is_viewed,
          tus.is_completed
        FROM tasks t
        INNER JOIN task_user_status tus
          ON t.id = tus.task_id
        WHERE tus.user_id = $1
        AND tus.is_completed = FALSE
        ORDER BY t.id DESC
        `,
        [decoded.id]
      );
    }

    // ================= ADMIN + OWNER =================
    else if (decoded.role === "admin" || decoded.role === "owner") {
      result = await pool.query(`
        SELECT 
          t.id,
          t.title,
          t.description,
          t.created_by,
          t.created_at,
          u_creator.name AS creator_name,

          COUNT(CASE WHEN tus.is_completed = TRUE THEN 1 END)::INT AS solved_count,

          COUNT(CASE WHEN tus.is_completed = FALSE THEN 1 END)::INT AS not_solved_count,

          COUNT(tus.user_id)::INT AS total_assigned_users,

          COALESCE(
            JSON_AGG(
              CASE 
                WHEN tus.is_completed = TRUE 
                THEN json_build_object(
                  'user_id', u.id,
                  'name', u.name
                )
              END
            ) FILTER (WHERE tus.is_completed = TRUE),
            '[]'
          ) AS solved_users,

          COALESCE(
            JSON_AGG(
              CASE 
                WHEN tus.is_completed = FALSE 
                THEN json_build_object(
                  'user_id', u.id,
                  'name', u.name
                )
              END
            ) FILTER (WHERE tus.is_completed = FALSE),
            '[]'
          ) AS pending_users

        FROM tasks t

        LEFT JOIN users u_creator
          ON t.created_by = u_creator.id

        LEFT JOIN task_user_status tus
          ON t.id = tus.task_id

        LEFT JOIN users u
          ON tus.user_id = u.id

        GROUP BY
          t.id,
          t.title,
          t.description,
          t.created_by,
          t.created_at,
          u_creator.name

        HAVING COUNT(
          CASE WHEN tus.is_completed = FALSE THEN 1 END
        ) > 0

        ORDER BY t.id DESC
      `);
    }

    // ================= INVALID ROLE =================
    else {
      return NextResponse.json(
        { message: "Forbidden" },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { tasks: result.rows },
      { status: 200 }
    );

  } catch (error) {
    console.log("GET TASKS ERROR:", error);

    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 }
    );
  }
}