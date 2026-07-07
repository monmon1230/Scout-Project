"use client";

export default function TravelCard({ travel }) {
  const percentage =
    (travel.bookings.length / travel.total_seats) * 100;

  return (
    <div className="bg-slate-200 rounded-2xl shadow-xl p-6 border border-slate-700 hover:scale-105 transition-all duration-300">
      {/* Title */}
      <h2 className="text-2xl font-bold text-cyan-400 mb-6">
        ✈️ {travel.title}
      </h2>

      {/* Travel Info */}
      <div className="space-y-4 text-gray-200">
        <div className="flex justify-between text-black font-bold">
          <span className="text-black font-bold">👥 Total Seats</span>
          <span className="font-bold text-black ">{travel.total_seats}</span>
        </div>

        <div className="flex justify-between">
          <span className="text-black font-bold">💰 Price</span>
          <span className="font-bold text-black">{travel.price} EGP</span>
        </div>

        <div className="flex justify-between">
          <span className="text-black font-bold">🎫 Bookings</span>
          <span className="font-bold text-black">
            {travel.bookings.length}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-6">
        <div className="flex justify-between text-sm text-gray-400 mb-2">
          <span className="text-black font-bold">Seats Filled</span>
          <span className="text-black font-bold">
            {travel.bookings.length}/{travel.total_seats}
          </span>
        </div>

        <div className="w-full h-3 bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-green-500 rounded-full transition-all duration-500"
            style={{
              width: `${percentage}%`,
            }}
          />
        </div>
      </div>

      {/* Button */}
      <button className="mt-8 w-full bg-cyan-500 hover:bg-cyan-600 text-white font-semibold py-3 rounded-xl transition-all duration-300 cursor-pointer">
        Show Bookings
      </button>
    </div>
  );
}