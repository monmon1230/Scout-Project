"use client";

import { useState } from "react";
import TaskCard from "./task";

export default function TaskList({
  tasks,
  users, // Added to receive the list of all users from the parent page
  onDelete,
  onEdit,
  role,
  userId,
  onSubmitSolution,
  onRefresh, // Added optional refresh function to update stats after assignment
}) {
  const [visible, setVisible] = useState(5);

  const safeTasks = tasks || [];

  // Function to handle assigning an extra user to a specific task
  const handleAssignUser = async (taskId, targetUserId) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: targetUserId }),
      });

      if (res.ok) {
        alert("User assigned successfully!");
        if (onRefresh) onRefresh(); // Refresh data if refresh function is provided
      } else {
        const errorData = await res.json();
        alert(errorData.message || "Failed to assign user");
      }
    } catch (err) {
      console.error("Assign error:", err);
    }
  };

  if (safeTasks.length === 0) {
    return (
      <div className="text-center mt-10 text-gray-500">
        No tasks found
      </div>
    );
  }

  return (
    <div className="space-y-4 px-4 py-2">
      {safeTasks.slice(0, visible).map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          role={role} // Safely passed to the child
          userId={userId} // Safely passed to the child
          users={users} // Safely passed to display the dropdown selection
          onDelete={() => onDelete(task.id)}
          onEdit={() => onEdit(task)}
          onAssignUser={handleAssignUser} // Connected to the newly integrated PUT function
          onSubmitSolution={onSubmitSolution}
        />
      ))}

      {visible < safeTasks.length && (
        <div className="flex justify-center pt-6">
          <button
            onClick={() => setVisible((prev) => prev + 5)}
            className="px-6 py-2 bg-black text-white rounded-lg transition hover:bg-gray-800"
          >
            Load More
          </button>
        </div>
      )}
    </div>
  );
}