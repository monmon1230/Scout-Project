import { getUser } from "@/lib/auth";
import pool from "@/lib/db";
import { NextResponse } from "next/server";


export async function PATCH(req,{params}){
    try{
        const user= getUser(req);
        if(!user){
            return NextResponse.json({message:"Unauthorized"},{status:404})
        }

        const { id: taskId } = await params;
        const userId= user.id;
        
        await pool.query(
            `INSERT INTO task_user_status (user_id,task_id,is_viewed,viewed_at)
             VALUES ($1, $2, true, NOW())
            ON CONFLICT  (user_id,task_id)
            Do UPDATE SET 
            is_viewed=true

            `,[taskId,userId]
        )

        return NextResponse.json({message:"Viewed"})
    }catch(error){
         return NextResponse.json({ message: "Error" }, { status: 500 });
    }

}