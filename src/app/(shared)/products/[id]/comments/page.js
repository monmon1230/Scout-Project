"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import CommentForm from "@/app/Components/shared/commentFormCom";
import { FaTrash } from "react-icons/fa";

export default function Page() {
  const { id } = useParams();

  const [role, setRole] = useState(null);
  const [userId, setUserId] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [openReplies, setOpenReplies] = useState({});
  const [replyText, setReplyText] = useState({});
  const [error, setError] = useState("");

  const canPostComment = role === "user";
  const canReply =
    role === "admin" || role === "owner" || role === "user";

  const fetchUser = async () => {
    try {
      const res = await fetch("/api/me", {
        credentials: "include",
      });

      const data = await res.json();

      setRole(data.role || "guest");
      setUserId(data.id || null);
    } catch (err) {
      console.error(err);
      setRole("guest");
      setUserId(null);
    }
  };

  const fetchComments = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await fetch(`/api/products/${id}/comments`);
      const data = await res.json();

      if (!Array.isArray(data)) {
        setComments([]);
        return;
      }

      const rootComments = data.filter((c) => !c.parent_id);
      const replies = data.filter((c) => c.parent_id);

      const structured = rootComments.map((comment) => ({
        ...comment,
        replies: replies.filter(
          (r) => Number(r.parent_id) === Number(comment.id)
        ),
      }));

      setComments(structured);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to load comments");
      setComments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  useEffect(() => {
    if (id) fetchComments();
  }, [id]);

  const canDelete = (commentUserId, productOwnerId) => {
    if (role === "owner") return true;

    if (
      commentUserId &&
      userId &&
      String(commentUserId) === String(userId)
    )
      return true;

    if (
      role === "admin" &&
      productOwnerId &&
      String(productOwnerId) === String(userId)
    )
      return true;

    return false;
  };

  const handleDelete = async (commentId) => {
    setDeletingId(commentId);

    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Unable to delete comment");
      }

      setComments((prev) =>
        prev
          .filter((c) => Number(c.id) !== Number(commentId))
          .map((c) => ({
            ...c,
            replies: (c.replies || []).filter(
              (r) => Number(r.id) !== Number(commentId)
            ),
          }))
      );
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to delete comment");
    } finally {
      setDeletingId(null);
    }
  };

  const handleReply = async (commentId) => {
    const text = replyText[commentId];

    if (!text?.trim()) return;

    try {
      const res = await fetch(`/api/comments/reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          commentId,
          reply: text,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to post reply");
      }

      const newReply = await res.json();

      setComments((prev) =>
        prev.map((c) =>
          Number(c.id) === Number(commentId)
            ? {
                ...c,
                replies: [
                  ...(c.replies || []),
                  {
                    ...newReply,
                    comment_id: Number(commentId),
                    name: newReply.name || "User",
                  },
                ],
              }
            : c
        )
      );

      setReplyText((prev) => ({
        ...prev,
        [commentId]: "",
      }));
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to post reply");
    }
  };

  const toggleReplies = (commentId) => {
    setOpenReplies((prev) => ({
      ...prev,
      [commentId]: !prev[commentId],
    }));
  };

  return (
    <div className="p-4 bg-black min-h-screen">
      {loading ? (
        <p className="text-white">Loading...</p>
      ) : error ? (
        <p className="text-red-400">{error}</p>
      ) : comments.length === 0 ? (
        <p className="text-white">No comments</p>
      ) : (
        comments.map((c) => (
          <div key={c.id} className="mb-6">
            {/* COMMENT */}
            <div className="bg-blue-700 text-white p-4 rounded">
              <p className="font-bold">{c.name}</p>
              <p className="text-sm">{c.comment}</p>

              <div className="flex gap-3 mt-2">
                <button
                  onClick={() => toggleReplies(c.id)}
                  className="text-xs underline"
                >
                  Replies ({c.replies?.length || 0})
                </button>

                {canDelete(c.user_id, c.product_owner_id) && (
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="text-red-200"
                    disabled={deletingId === c.id}
                  >
                    <FaTrash />
                  </button>
                )}
              </div>
            </div>

            {/* REPLIES */}
            {openReplies[c.id] && (
              <div className="ml-6 mt-2 border-l pl-3">
                {c.replies?.length > 0 ? (
                  c.replies.map((r) => (
                    <div
                      key={r.id}
                      className="bg-gray-100 p-3 mb-2 rounded flex justify-between items-start"
                    >
                      <div className="flex-1">
                        <p className="font-bold text-xs text-blue-700 mb-1">
                          {r.name}
                        </p>

                        <p className="text-black text-sm break-words">
                          {r.reply || r.comment}
                        </p>
                      </div>

                      {canDelete(r.user_id, r.product_owner_id) && (
                        <button
                          onClick={() => handleDelete(r.id)}
                          className="text-red-600 text-xs p-1 ml-2 hover:text-red-800"
                        >
                          <FaTrash />
                        </button>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-gray-400 text-xs">No replies</p>
                )}

                {canReply && (
                  <div className="flex gap-2 mt-2">
                    <input
                      value={replyText[c.id] || ""}
                      onChange={(e) =>
                        setReplyText((prev) => ({
                          ...prev,
                          [c.id]: e.target.value,
                        }))
                      }
                      className="border p-1.5 flex-1 text-black bg-white text-sm rounded"
                      placeholder="Write a reply..."
                    />

                    <button
                      onClick={() => handleReply(c.id)}
                      className="bg-white text-black px-4 py-1 text-sm font-semibold rounded"
                    >
                      Send
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))
      )}

      {/* COMMENT FORM */}
      {canPostComment && (
        <div className="mt-6">
          <CommentForm onSuccess={fetchComments} />
        </div>
      )}
    </div>
  );
}