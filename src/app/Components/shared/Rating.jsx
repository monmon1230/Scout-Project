"use client";

import React, { useEffect, useState } from "react";

const Rating = ({ productId }) => {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);

  // ======================
  // LOAD USER RATING
  // ======================
  useEffect(() => {
    if (!productId) return;

    const loadRating = async () => {
      try {
        const res = await fetch("/api/rate/get", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ productId }),
        });

        const data = await res.json();

        setRating(data.rating || 0);
      } catch (err) {
        console.error("Load rating error:", err);
      }
    };

    loadRating();
  }, [productId]);

  // ======================
  // HANDLE RATE
  // ======================
  const handleRate = async (star) => {
    try {
      setRating(star); // optimistic UI
      setHover(star);

      const res = await fetch("/api/rate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId,
          value: star,
        }),
      });

      const data = await res.json();

      console.log("Save rating:", data);

      // مهم: من الداتا اللي جاية من الباك
      setRating(data?.data?.value || star);
    } catch (err) {
      console.error("Rate error:", err);
    }
  };

  const currentStars = hover || rating;

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          onClick={() => handleRate(star)}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
          className={`cursor-pointer text-xl ${
            currentStars >= star
              ? "text-yellow-400"
              : "text-slate-500"
          }`}
        >
          {currentStars >= star ? "★" : "☆"}
        </span>
      ))}
    </div>
  );
};

export default Rating;