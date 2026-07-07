"use client";

import Card from "@/app/Components/shared/Card";
import { useEffect, useState } from "react";

export default function TravelsPage() {
  const [travels, setTravels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [role, setRole] = useState(null);
  const [userId, setUserId] = useState(null);

  /* PAGINATION */
  const [currentPage, setCurrentPage] = useState(1);
  const cardsPerPage = 3;

  const fetchTravels = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await fetch("/api/travels", {
        method: "GET",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      setTravels(data.travels || []);
      setRole(data.role);
      setUserId(data.userId);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTravels();
  }, []);

  /* PAGINATION LOGIC */
  const indexOfLastCard = currentPage * cardsPerPage;
  const indexOfFirstCard = indexOfLastCard - cardsPerPage;
  const currentTravels = travels.slice(
    indexOfFirstCard,
    indexOfLastCard
  );

  

  const totalPages = Math.ceil(
    travels.length / cardsPerPage
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin h-16 w-16 border-4 border-blue-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (error) {
    return (
      <h1 className="text-red-500 text-center">
        {error}
      </h1>
    );
  }



  return (
    <div className="min-h-screen bg-gray-100 px-6 py-10">
      <h1 className="text-3xl font-bold text-center mb-10 text-black">
        Explore Travels
      </h1>

      {travels.length === 0 ? (
        <p className="text-center text-gray-500">
          No travels found
        </p>
      ) : (
        <>
          {/* CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {currentTravels.map((travel) => {
              const seats = travel.total_seats || 0;
              const available =
                travel.available_seats || 0;

              const isOwner = role === "owner";
              const isAdminOwner =
                role === "admin" &&
                travel.user_id === userId;

              return (
                <Card
                  key={travel.id}
                  item={travel}
                  role={role}
                  userId={userId}
                  type="travel"
                  refreshData={fetchTravels}
                  showBookingsButton={
                    isOwner || isAdminOwner
                  }
                  fields={[
                    {
                      label: "Title",
                      value: travel.title,
                    },
                    {
                      label: "Description",
                      value: travel.description,
                    },
                    {
                      label: "Destination",
                      value: travel.location,
                    },
                    {
                      label: "Price",
                      value: `$${travel.price}`,
                    },
                    {
                      label: "Seats",
                      value: `${available} / ${seats}`,
                    },
                    {
                      label: "Date",
                      value: `${travel.start_date?.slice(
                        0,
                        10
                      )} → ${travel.end_date?.slice(
                        0,
                        10
                      )}`,
                    },
                    {
                      label: "Created By",
                      value: travel.creator_name,
                    },
                  ]}
                />
              );
            })}
          </div>

          {/* PAGINATION BUTTONS */}
          <div className="flex justify-center gap-3 mt-10">
            <button
              disabled={currentPage === 1}
              onClick={() =>
                setCurrentPage((prev) => prev - 1)
              }
              className="px-4 py-2 bg-gray-700 text-white rounded disabled:opacity-50"
            >
              Previous
            </button>

            {[...Array(totalPages)].map((_, index) => (
              <button
                key={index}
                onClick={() =>
                  setCurrentPage(index + 1)
                }
                className={`px-4 py-2 rounded ${
                  currentPage === index + 1
                    ? "bg-blue-600 text-white"
                    : "bg-white text-black border"
                }`}
              >
                {index + 1}
              </button>
            ))}

            <button
              disabled={currentPage === totalPages}
              onClick={() =>
                setCurrentPage((prev) => prev + 1)
              }
              className="px-4 py-2 bg-gray-700 text-white rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}