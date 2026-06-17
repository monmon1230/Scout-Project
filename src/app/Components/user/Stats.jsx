"use client"
import React from 'react';
import {useRouter} from "next/navigation"
import QuickActions from '../admin/QuickActions';

const Stats = () => {
    const router=useRouter();
  return (
       <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 bg-blue-500/10 p-4 rounded-2xl border border-blue-500/20">
   
         <div className=" border border-white/10 bg-blue-300 p-4 rounded-xl flex flex-row justify-between ">
         <div className='flex flex-col '>    
           <h2 className="text-white  font-bold text-white ">Tasks</h2>
           <p className=" text-white">All Tasks : </p>
         </div>
          <button className=" border border-2 p-2 m-2 text-center cursor-pointer rounded-lg hover:bg-blue-600 w-40" onClick={()=>router.push("/profile/tasks")}>See All Tasks</button>
         </div>
   
         <div className=" border border-white/10 bg-blue-300 p-4 rounded-xl flex flex-row justify-between">
       <div className='flex flex-col '>    
           <h2 className="text-white  font-bold text-white ">Complete Tasks</h2>
           <p className=" text-white">Complete Tasks :  </p></div> </div>
   
         <div className=" border border-white/10 bg-blue-300 p-4 rounded-xl flex flex-col">
           <p className="text-white text-sm">Rank</p>
           <h3 className="text-2xl font-bold mt-1">A+</h3>
         </div>
   
         <div  className=" border border-white/10 bg-blue-300 p-4 rounded-xl flex flex-col">
           <p className="text-white text-sm">Activity</p>
           <h3 className="text-2xl font-bold mt-1">89%</h3>
         </div>
         
         <QuickActions/>
   
       </div>
  )
}

export default Stats