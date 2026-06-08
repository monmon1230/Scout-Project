import { getUser } from "@/lib/auth";
import pool from "@/lib/db";
import { NextResponse } from "next/server";

 

 export async function PATCH(req,{params}){
    try{
        const user = getUser();
        if(!user){
            return NextResponse.json({message:'Unauthorized'},{status:404})
        }
        const taskId=params.id;
        const userId=user.id;

        await pool.query(
            `UPDATE task_user_status SET is_compelete=true, completed_at=NOW() WHERE task_id=$1 AND user_id =$2`,[taskId,userId]
        )

        return NextResponse.json({message:"Compeleted"})
    }catch(err){
        return NextResponse.json({message:"Server Error"},{status:500})
    }
 }