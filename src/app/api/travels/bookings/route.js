import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function GET (req){
  try{
      const user=await getUser(req); 
  if(!user){
    return NextResponse.json({message:"Unauthorized"},{status:401})
  };
  let result;

  if(user.role==="owner"){
    result=await pool.query(`
      SELECT bookings.*, travels.title,travels.total_seats,travels.price,users.name,users.email
      FROM bookings 
      JOIN travels ON bookings.travel_id = travels.id 
      JOIN users ON bookings.user_id=users.id 
      WHERE travels.end_date < CURRENT_DATE `)
  }else if(user.role==="admin"){
    result =await pool.query(`SELECT bookings.* , users.name, travels.title FROM bookings
       JOIN travels ON bookings.travel_id=travels.id 
       JOIN users ON bookings.user_id=users.id WHERE travels.user_id=$1`,[user.id])
  }else{
    result=await pool.query(`SELECT bookings.*, travels.title,users.name FROM bookings JOIN travels ON bookings.travel_id=travels.id JOIN users ON bookings.user_id=users.id WHERE bookings.user_id=$1`,[user.id])
  }
  const travelsMap = {};
  for (const row of result.rows) {
  if (!travelsMap[row.travel_id]) {
    travelsMap[row.travel_id] = {
      id: row.travel_id,
      title: row.title,
      total_seats: row.total_seats,
      price: row.price,
      bookings: [],
    };
  }

  travelsMap[row.travel_id].bookings.push({
    bookingId: row.id,
    userId: row.user_id,
    name: row.name,
    email: row.email,
    seats: row.seats,
    bookingDate: row.created_at,
  });
}

const travels = Object.values(travelsMap);
  return NextResponse.json(travels)
  }catch(error){
    return NextResponse.json({message:error.message},{status:500})
  }

}