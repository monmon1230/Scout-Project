"use client";

import { useState } from "react";
import { useParams } from "next/navigation";

export default function CommentForm({ onSuccess }) {
  const params = useParams();
  const productId = params.id;

  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!comment.trim()) return;

    try {
      setLoading(true);

      const res = await fetch(
        `/api/products/${productId}/comments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ comment }),
        }
      );

      if (!res.ok) throw new Error("Failed to send comment");

      setComment("");

      // 🔥 أهم سطر: تحديث الصفحة بعد الإضافة
      onSuccess?.();

    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white flex flex-col mt-auto">
      <form onSubmit={handleSubmit} className="p-4">
        <div className="flex items-center gap-3 bg-black rounded-2xl p-2">

          <textarea
            className="flex-1 bg-green-400 text-white p-3 rounded-lg outline-none"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Write a comment..."
          />

          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 px-4 py-2 text-white rounded-lg disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send"}
          </button>

        </div>
      </form>
    </div>
  );
}