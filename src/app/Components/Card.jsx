"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Rating from "./Rating";
import { FaShoppingCart, FaTrash, FaEdit } from "react-icons/fa";

const Card = ({ product }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showNotification, setShowNotification] = useState("");

  const router = useRouter();

  const {
    id,
    image,
    name,
    price,
    category,
  } = product;

  // =========================
  // ADD TO CART
  // =========================
  const handleAddToCart = async () => {
    setIsAdding(true);

    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          productId: id,
          quantity: 1,
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        setShowNotification("Please login first");
        setTimeout(() => router.push("/login"), 1000);
        return;
      }

      if (!response.ok) {
        setShowNotification(data.message || "Failed to add to cart");
        return;
      }

      setShowNotification("🛒 Added to cart!");
      setTimeout(() => setShowNotification(""), 2000);
    } catch (error) {
      setShowNotification("❌ Error adding to cart");
    } finally {
      setIsAdding(false);
    }
  };

  // =========================
  // DELETE PRODUCT
  // =========================
  const handleDelete = async () => {
    if (!confirm("Are you sure?")) return;

    setIsDeleting(true);

    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        setShowNotification(data.message || "Delete failed");
        return;
      }

      setShowNotification("🗑️ Deleted successfully");
      setTimeout(() => setShowNotification(""), 2000);

      router.refresh();
    } catch (err) {
      console.log(err);
      setShowNotification("Server error");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      {/* Notification */}
      {showNotification && (
        <div className="fixed top-5 right-5 bg-emerald-500 text-white px-5 py-3 rounded-lg shadow-lg z-50 animate-bounce">
          {showNotification}
        </div>
      )}

      <div className="group flex flex-col bg-blue-800 rounded-xl border border-white shadow-md transition hover:-translate-y-1 hover:shadow-2xl w-full max-w-[260px]">

        {/* IMAGE */}
        <div className="relative h-50">
          <img
            src={image}
            alt={name}
            className="w-full h-full object-cover group-hover:scale-110 transition"
          />

          <span className="absolute top-2 right-2 bg-blue-600 text-white text-[10px] px-2 py-1 rounded-md">
            {category}
          </span>
        </div>

        {/* CONTENT */}
        <div className="flex flex-col p-3 font-bold">

          <h2 className="text-sm text-white line-clamp-1">
            {name}
          </h2>

          <div className="flex justify-between mt-2">
            <p className="text-lg text-blue-400">${price}</p>
            <Rating productId={id} userId={null} />
          </div>

          {/* ACTIONS */}
          <div className="flex justify-between mt-3">

            {/* CART */}
            <button
              onClick={handleAddToCart}
              disabled={isAdding}
              className="hover:scale-110 transition"
            >
              <FaShoppingCart
                size={22}
                className={isAdding ? "animate-spin text-white cursor-pointer" : "text-white cusror-pointer"}
              />
            </button>

            {/* EDIT */}
            <button
              onClick={() => router.push(`/products/${id}/edit`)}
              className="text-yellow-400 hover:scale-110 transition cursor-pointer "
            >
              <FaEdit />
            </button>

            {/* DELETE */}
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="text-red-500 hover:scale-110 transition"
            >
              <FaTrash
                size={20}
                className={isDeleting ? "animate-pulse" : ""}
              />
            </button>

          </div>

          {/* DETAILS */}
          <button
            onClick={() => router.push(`/products/${id}/comments`)}
            className="mt-3 w-full py-2 bg-green-600 text-white rounded-lg hover:bg-blue-500 transition"
          >
            Comment
          </button>

        </div>
      </div>
    </>
  );
};

export default Card;