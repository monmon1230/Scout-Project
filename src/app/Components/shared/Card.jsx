"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FaShoppingCart,
  FaTrash,
  FaEdit,
  FaComment,
} from "react-icons/fa";

const Card = ({
  item,
  role,
  userId,
  type,
  fields = [],
  refreshData,
  showBookingsButton = false,
  bookingLink = "",
}) => {
  const router = useRouter();

  const [images, setImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] =
    useState(0);

  const [cartLoading, setCartLoading] =
    useState(false);

  const [bookingLoading, setBookingLoading] =
    useState(false);

  /* =========================
     PARSE IMAGES
  ========================= */
  useEffect(() => {
    let parsed = [];

    if (item?.images) {
      try {
        parsed = Array.isArray(item.images)
          ? item.images
          : JSON.parse(item.images);
      } catch {
        parsed = [];
      }
    } else if (item?.image) {
      try {
        if (
          typeof item.image === "string" &&
          item.image.startsWith("[")
        ) {
          parsed = JSON.parse(item.image);
        } else {
          parsed = [item.image];
        }
      } catch {
        parsed = [item.image];
      }
    }

    parsed = parsed.filter((img) => img);

    setImages(parsed);
    setCurrentImageIndex(0);
  }, [item]);

  /* =========================
     IMAGE SLIDER
  ========================= */
  useEffect(() => {
    if (images.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentImageIndex((prev) =>
        prev + 1 >= images.length ? 0 : prev + 1
      );
    }, 5000);

    return () => clearInterval(interval);
  }, [images.length]);

  /* =========================
     ROLES
  ========================= */
  const currentRole = role || "guest";

  const isTravelOwner =
    userId &&
    item?.user_id &&
    String(userId) === String(item.user_id);

  const canBuy =
    currentRole === "user" &&
    type === "product";

  const canBook =
    currentRole === "user" &&
    type === "travel" &&
    item.available_seats > 0 &&
    item.is_completed === false;

  const canEditDelete =
    currentRole === "owner" ||
    (currentRole === "admin" &&
      isTravelOwner);

  const canSeeBookings =
    type === "travel" &&
    (
      currentRole === "owner" ||
      (currentRole === "admin" &&
        isTravelOwner)
    );

  /* =========================
     DELETE
  ========================= */
  const handleDelete = async () => {
    try {
      const endpoint =
        type === "product"
          ? `/api/products/${item.id}`
          : `/api/travels/${item.id}`;

      const res = await fetch(endpoint, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || "Delete failed"
        );
      }

      alert(data.message);
      refreshData?.();
    } catch (err) {
      alert(err.message);
    }
  };

  /* =========================
     ADD TO CART
  ========================= */
  const handleAddToCart = async () => {
    try {
      setCartLoading(true);

      const res = await fetch("/api/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          productId: item.id,
          quantity: 1,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || "Add to cart failed"
        );
      }

      alert(data.message);
      refreshData?.();
    } catch (err) {
      alert(err.message);
    } finally {
      setCartLoading(false);
    }
  };

  /* =========================
     BOOK TRAVEL
  ========================= */
  const handleBook = async () => {
    try {
      setBookingLoading(true);

      const res = await fetch(
        `/api/travels/${item.id}/booking`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            seats: 1,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || "Booking failed"
        );
      }

      alert(data.message);
      refreshData?.();
    } catch (err) {
      alert(err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-4 hover:scale-[1.03] transition">
      {/* IMAGES */}
      {images.length > 0 && (
        <div className="relative">
          <img
            src={images[currentImageIndex]}
            alt={item.title || item.name}
            className="w-full h-48 object-cover rounded"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />

          {images.length > 1 && (
            <div className="absolute bottom-2 right-2 bg-black/60 text-white px-2 py-1 rounded text-xs">
              {currentImageIndex + 1} / {images.length}
            </div>
          )}
        </div>
      )}

      {/* TITLE */}
      <h2 className="mt-3 text-xl font-bold text-red-500">
        {item.title || item.name}
      </h2>

      {/* DETAILS */}
      <div className="mt-3 space-y-2">
        {fields.map((field, index) => (
          <p
            key={index}
            className="text-black"
          >
            <span className="font-bold">
              {field.label}:
            </span>{" "}
            {field.value}
          </p>
        ))}
      </div>

      {/* ACTIONS */}
      <div className="flex gap-4 mt-4 flex-wrap">

        {/* USER PRODUCT */}
        {canBuy && (
          <button
            onClick={handleAddToCart}
            disabled={cartLoading}
            className="text-green-600 text-xl"
          >
            <FaShoppingCart />
          </button>
        )}

        {/* SEE ALL COMMENTS */}
        {type === "product" && (
          <button
            onClick={() =>
              router.push(
                `/products/${item.id}/comments`
              )
            }
            className="text-blue-600 text-xl"
          >
            <FaComment />
          </button>
        )}

        {/* USER BOOK TRAVEL */}
        {canBook && (
          <button
            onClick={handleBook}
            disabled={bookingLoading}
            className="bg-green-600 text-white px-4 py-2 rounded"
          >
            {bookingLoading
              ? "Booking..."
              : "Book Now"}
          </button>
        )}

        {/* EDIT */}
        {canEditDelete && (
          <button
            onClick={() =>
              router.push(
                `/${type}s/${item.id}/edit`
              )
            }
            className="text-yellow-500 text-xl cursor-pointer hover:scale-105 transition"
          >
            <FaEdit />
          </button>
        )}

        {/* DELETE */}
        {canEditDelete && (
          <button
            onClick={handleDelete}
            className="text-red-500 text-xl cursor-pointer hover:scale-105 transition"
          >
            <FaTrash />
          </button>
        )}

        {/* SEE ALL BOOKINGS */}
        {showBookingsButton &&
          canSeeBookings && (
            <button
              onClick={() =>
                router.push(
                bookingLink ||
              `/travels/${item.id}/booking`
)
              }
              className="w-full bg-blue-600 text-white px-4 py-2 rounded"
            >
              See All Bookings
            </button>
          )}
      </div>
    </div>
  );
};

export default Card;