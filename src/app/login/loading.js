import React from 'react'

const LoadingPage = () => {
  return (
    <div className=' flex flex-col justify-center items-center h-screen bg-cover bg-center' style={{ backgroundImage: "url('/scoute.png')" }}>
        <div className='animate-spin w-20 h-20 text-green-500  rounded-full border-b border-green-500'></div>
   </div>
  )
}

export default LoadingPage