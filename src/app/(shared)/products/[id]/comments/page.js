"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import CommentForm from "@/app/Components/shared/commentFormCom";
import { FaTrash } from "react-icons/fa";

export default function Page() {
  const { id } = useParams();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  // 🔥 fetch comments
  const fetchComments = async () => {
    try {
      setLoading(true);

      const res = await fetch(`/api/products/${id}/comments`);

      const data = await res.json();
      setComments(data || []);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  // 🔥 load on id change
  useEffect(() => {
    if (!id) return;
    fetchComments();
  }, [id]);

  // 🗑 delete comment
const handleDelete = async (commentId) => {
  setDeletingId(commentId);

  try {
    await fetch(`/api/comments/${commentId}`, {
      method: "DELETE",
    });

    setComments((prev) =>
      prev.filter((c) => c.id !== commentId)
    );
  } catch (err) {
    console.log(err);
  } finally {
    setDeletingId(null);
  }
};

  return (
    <div className="p-4 bg-black ">

      <div className="space-y-3 mb-6 text-black">

        {loading ? (
          <p className="text-white">Loading...</p>
        ) : comments.length === 0 ? (
          <p className="text-white">No comments yet</p>
        ) : (
          comments.map((c) => (
            <div
              key={c.id}
              className="bg-gray-100 p-4 mt-2 flex justify-between rounded-2xl"
            >
              <div>
                <p className="font-bold  ">{c.name}</p>
                <p className="text-red font-bold">{c.comment}</p>
              </div>

              <button
                onClick={() => handleDelete(c.id)}
                disabled={deletingId === c.id}
                className="text-red-500 hover:scale-110 transition"
              >
                <FaTrash
                  className={deletingId === c.id ? "animate-pulse" : ""}
                />
              </button>
            </div>
          ))
        )}

      </div>

      <CommentForm productId={id} />
    </div>
  );
}