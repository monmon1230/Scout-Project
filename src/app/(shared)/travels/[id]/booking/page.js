"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function BookingPage() {
  const { id } = useParams();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await fetch(`/api/travels/${id}/bookings`, {
        method: "GET",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to fetch bookings");
      }

      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchBookings();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-gray-100">
        <div className="w-14 h-14 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-gray-100">
        <div className="bg-white shadow-lg p-8 rounded-xl">
          <h1 className="text-red-500 text-2xl font-bold">{error}</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 px-6 py-10">
      <div className="max-w-6xl mx-auto">
        {/* HEADER */}
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-bold text-gray-800">
            Travel Bookings
          </h1>
          <p className="text-gray-500 mt-2">
            People who booked this trip
          </p>
        </div>

        {/* EMPTY */}
        {bookings.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md p-8 text-center">
            <h2 className="text-2xl font-semibold text-gray-700">
              No bookings found
            </h2>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {bookings.map((booking) => (
              <div
                key={booking.id}
                className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition duration-300"
              >
                {/* USER */}
                <div className="flex items-center gap-4 mb-5">
                  {/* USER IMAGE */}
                  {booking.user_image ? (
                    <img
                      src={booking.user_image}
                      alt={booking.user_name}
                      onClick={() => setSelectedImage(booking.user_image)}
                      className="w-16 h-16 rounded-full object-cover cursor-pointer border-2 border-blue-500"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-blue-600 text-white flex items-center justify-center text-xl font-bold">
                      {(booking.user_name || "U").charAt(0)}
                    </div>
                  )}

                  {/* USER INFO */}
                  <div>
                    <h2 className="text-lg font-bold text-gray-800">
                      {booking.user_name || "Unknown User"}
                    </h2>
                    <p className="text-sm text-gray-500">
                      {booking.user_email || "No Email"}
                    </p>
                  </div>
                </div>

                {/* BOOKING DETAILS */}
                <div className="space-y-2 text-gray-700">
                  <p>
                    <span className="font-semibold">Seats:</span>{" "}
                    {booking.seats}
                  </p>

                  <p>
                    <span className="font-semibold">Booked At:</span>{" "}
                    {booking.booked_at?.slice(0, 10)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* IMAGE MODAL */}
      {selectedImage && (
        <div
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 bg-black/80 flex justify-center items-center z-50"
        >
          <img
            src={selectedImage}
            alt="User"
            className="max-w-[90%] max-h-[90%] rounded-xl shadow-2xl cursor-pointer hover:scale-110 transition"
          />
        </div>
      )}
    </div>
  );
}