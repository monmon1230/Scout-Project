"use client";

import { useState } from "react";

export default function SubmitSolutionPage({
  task,
  onSubmit,
}) {
  const [solution, setSolution] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!solution.trim()) return;

    try {
      setLoading(true);

      await onSubmit({
        taskId: task.id,
        solution: solution.trim(),
      });

      setSolution("");

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white shadow rounded-lg">

      <h1 className="text-xl font-bold mb-3">
        {task.title}
      </h1>

      <p className="text-gray-600 mb-4">
        {task.description}
      </p>

      <textarea
        className="w-full p-3 border rounded mb-4 min-h-[150px]"
        placeholder="Write your solution..."
        value={solution}
        onChange={(e) => setSolution(e.target.value)}
      />

      <button
        onClick={handleSubmit}
        disabled={!solution.trim() || loading}
        className="w-full bg-green-600 text-white p-3 rounded"
      >
        {loading ? "Submitting..." : "Submit Solution"}
      </button>

    </div>
  );
}