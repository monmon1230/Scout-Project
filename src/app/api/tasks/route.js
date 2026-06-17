import { cookies } from "next/headers";
import {NextResponse} from "next/server";
import jwt, { decode } from "jsonwebtoken";
import pool from "@/lib/db";


export async function POST(req){
    try{
    const {title,description,assignedTo}=await req.json();
    if(!title || !description||!assignedTo){
        return NextResponse.json({message:"Title and description are required"},{status:400})
    }
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if(!token){
        return NextResponse.json({message:"Unauthorized"},{status:401})
    }
   // data in Login i,ve
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
//    role Check
        if (decoded.role !== "admin" && decoded.role !== "owner") {
                 return NextResponse.json( { message: "Forbidden" },{ status: 403 });
}
//add my data in database
const result = await pool.query(
  `INSERT INTO tasks (title, description, created_by, assigned_to)
   VALUES ($1, $2, $3, $4)
   RETURNING *`,
  [title, description, decoded.id, assignedTo]
);

//give response to client
   return NextResponse.json(
  {message: "Task created successfully",task: result.rows[0]},{ status: 201 });
    }catch(error){
        return NextResponse.json({ message: "Server error" },{ status: 500 });
    }
  
}

export async function GET(req) {
  try {
    // =====================
    // 1. GET USER FROM COOKIE
    // =====================
    const token = (await cookies()).get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // const userId = decoded.id;

    if(decoded.role!== 'owner'){
      return NextResponse.json({message:'Forbidden - Owner only'},{status:403})
    }

    // =====================
    // 2. FETCH TASKS FROM DB
    // =====================
   const result = await pool.query(
  "SELECT * FROM tasks ORDER BY id DESC"
);

    // =====================
    // 3. RETURN DATA AS JSON
    // =====================
    return NextResponse.json(
      {
        tasks: result.rows,
      },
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

