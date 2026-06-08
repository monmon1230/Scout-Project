import db from "@/lib/db";
import {NextResponse}from "next/server";

export async function POST(request){
  try{
    const {email,code}=await request.json();
    const result=await db.query("SELECT * FROM users WHERE email=$1",[email]);
    if(result.rows.length===0){
      return NextResponse.json({message:"User not found"},{status:400})
    }
    const user=result.rows[0];
    if (user.verification_code !== code) {
      return NextResponse.json({ message: "Invalid verification code" }, { status: 400 });
    }

    if (new Date(user.verification_expires) < new Date()) {
      return NextResponse.json({ message: "Verification code expired" }, { status: 400 });
    }

    await db.query(
      `
      UPDATE users
      SET
      is_verified = true,
      verification_code = NULL,
      verification_expires = NULL
      WHERE id = $1
    `,
      [user.id]
    );
      return NextResponse.json(
      {
        message:
          "Email verified successfully",
      },
      { status: 200 }
    );
  } catch (error) {
    console.log(error);

    return NextResponse.json(
      { message: "Server Error" },
      { status: 500 }
    );
  }
};