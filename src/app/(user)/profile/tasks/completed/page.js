"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const CompletedTasksPage = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const router = useRouter();

  const fetchCompletedTasks = async () => {
    try {
      const res = await fetch("/api/tasks/completed");
      const data = await res.json();

      if (data.success) {
        setTasks(data.data);
      }
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  };
        useEffect(() => {
          fetchCompletedTasks();
        }, []);


  // Delete task
 const handleDelete = async (taskId) => {
  const confirmDelete = confirm(
    "Are you sure you want to delete this task?"
  );

  if (!confirmDelete) return;

  try {
    const res = await fetch(`/api/tasks/${taskId}`, {
      method: "DELETE",
    });

    const data = await res.json();

    console.log("Delete response:", data);

   if (res.ok) {
  setTasks((prev) =>
    prev.filter((task) => task.id !== taskId)
  );
}
  } catch (error) {
    console.error("Delete error:", error);
  }
};




  if (loading) {
    return (
      <div className="text-white text-center mt-10">
          <div className='animate-spin w-20 h-20 border-b border-blue-600 text-white'></div>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="text-white text-center mt-10">
        No completed tasks found
      </div>
    );
  }

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-white text-2xl font-bold">
        Completed Tasks
      </h1>

      {tasks.map((task) => (
        <div
          key={task.id}
          className="bg-slate-800 p-4 rounded-xl"
        >
          <h2 className="text-white text-xl font-semibold">
            {task.title || `Task #${task.task_id}`}
          </h2>

          <p className="text-slate-400 mt-2">
            {task.description || "No description"}
          </p>

          <p className="text-green-400 mt-3">
            Completed At:{" "}
            {task.completed_at
              ? new Date(task.completed_at).toLocaleString()
              : "N/A"}
          </p>

          {/* Buttons */}
          <div className="flex gap-3 mt-4">
        

            <button
              onClick={() => handleDelete(task.id)}
              className="px-4 py-2 bg-red-500 rounded-lg text-white hover:bg-red-600 transition"
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default CompletedTasksPage;