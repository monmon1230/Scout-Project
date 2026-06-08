import pool from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(){
    const result = await pool.query(
        ` SELECT t.id, t.title, t.description, u.name AS user_name,  tus.is_viewed,  tus.is_completed,  tus.viewed_at,  tus.completed_at
    FROM tasks t
    LEFT JOIN task_user_status tus ON t.id = tus.task_id
    LEFT JOIN users u ON u.id = tus.user_id
    ORDER BY t.id DESC`
    )

    return NextResponse.json(result.rows)
}