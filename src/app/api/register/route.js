import {NextResponse} from "next/server";
import db from "@/lib/db";
import bcrypt from "bcrypt";
import {sendVerificationEmail} from '@/lib/sendEmail';

export async function POST(req){

    try {
      
      const {name,email,password} =await req.json();
      console.log(name,email,password);

      if(!name || !email || !password){
        return  NextResponse.json({message:"All filds are required"},{status:400})
      }
      
      const ExistingUser =await db.query(
        "SELECT * FROM users WHERE email =$1",[email]
      );
      if(ExistingUser.rows.length > 0){
        return NextResponse.json({message:"Email already exists"},{status:400})
      }
      const hashedPassword= await bcrypt.hash(password,10);
      const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expires = new Date(Date.now() + 15 * 60 * 1000);
      await db.query(
        'INSERT INTO users (name,email,password,is_verified,verification_code,verification_expires,role) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [name, email, hashedPassword, false, verificationCode, expires, "user"]
      );

      try {
        await sendVerificationEmail(email, verificationCode);
      } catch (error) {
        console.error("Failed to send verification email:", error);
        return NextResponse.json(
          { message: error?.message || "Failed to send verification email." },
          { status: 500 }
        );
      }

      return NextResponse.json({ message: "Account created successfully. check your email" }, { status: 201 });
    } catch (error) {
      console.log(error);
      return NextResponse.json({ message: "server Error" }, { status: 500 });
    }
}