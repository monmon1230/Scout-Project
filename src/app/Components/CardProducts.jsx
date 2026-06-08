import React from 'react'
import Image from 'next/image'

const CardProducts = ({imgSrc,discription}) => {
  return (
    <div className='w-full sm:w-80 h-60 rounded-2xl border border-white/30 bg-white/10 backdrop-blur-md flex flex-col hover:shadow-xl transition-shadow'>
        <div className="relative w-full h-[50%] rounded-t-xl overflow-hidden">
          <Image
            src={imgSrc}
            alt="Product"
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, 320px"
          />
        </div>
        <div className="p-4 text-black text-sm sm:text-base flex-1 flex items-center">{discription}</div>
    </div>
  )
}

export default CardProducts