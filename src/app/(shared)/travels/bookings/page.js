'use client'
import TravelsCard from '@/app/Components/admin/TravelsCard';
import React, { useEffect, useState } from 'react'

const history = () => {
  const [bookings, setBookings]=useState([]);
  const [travels,setTravels]=useState([]);
  const fetchTravels  =async ()=>{
   try {
    const res = await fetch("/api/travels/bookings", {
      credentials: "include",
    });

    const data = await res.json();

    setTravels(data);
  } catch (err) {
    console.error(err);
  }
  }
  useEffect(()=>{
    fetchTravels ();
  },[])
  return (
   <div className="min-h-screen bg-[#f5f5f5] p-8">
  <div className="max-w-7xl mx-auto">
    <h1 className="text-4xl font-bold text-center text-gray-900">
      Travel Bookings
    </h1>

    <p className="text-center text-gray-500 mt-2 mb-10">
      Manage all travel bookings in one place
    </p>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
      {travels.map((travel) => (
        <TravelsCard
          key={travel.id}
          travel={travel}
        />
      ))}
    </div>
  </div>
</div>
    
  )
}

export default history