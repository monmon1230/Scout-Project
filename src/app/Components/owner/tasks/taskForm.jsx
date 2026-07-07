import { useState, useEffect } from "react";

export default function TaskForm({
  users,
  onSubmit,
  editingTask,
  setEditingTask,
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title || "");
      setDescription(editingTask.description || "");
      setAssignedTo(
        editingTask.assigned_to ||
        editingTask.assignedTo ||
        editingTask.user_id ||
        ""
      );
    } else {
      setTitle("");
      setDescription("");
      setAssignedTo("");
    }
  }, [editingTask]);

  const isValid = title.trim() && description.trim() && assignedTo;

  const handleSubmit = async () => {
    if (!isValid || submitting) return;

    try {
      setSubmitting(true);

      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        assignedTo,
      });

      setTitle("");
      setDescription("");
      setAssignedTo("");
      setEditingTask(null);
    } catch (error) {
      console.error("Error submitting task:", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border p-6 bg-white shadow-md text-black">
      <h2 className="text-xl font-bold mb-4">
        {editingTask ? "Edit Task" : "Create Task"}
      </h2>

      <input
        className="w-full p-3 border rounded mb-3 bg-gray-50 focus:outline-blue-500"
        placeholder="Task Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <textarea
        className="w-full p-3 border rounded mb-3 bg-gray-50 focus:outline-blue-500 min-h-[100px]"
        placeholder="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      <select
        className="w-full p-3 border rounded mb-4 bg-gray-50 focus:outline-blue-500"
        value={assignedTo}
        onChange={(e) => setAssignedTo(e.target.value)}
      >
        <option value="">Select User / Target</option>
        <option value="all" className="font-bold text-blue-600">All Users (Broadcast)</option>
        {(users || []).map((u) => (
          <option key={u.id} value={u.id}>
            {u.name} ({u.role})
          </option>
        ))}
      </select>

      <button
        disabled={!isValid || submitting}
        onClick={handleSubmit}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white p-3 rounded-xl font-medium transition"
      >
        {submitting
          ? "Saving..."
          : editingTask
          ? "Update Task"
          : "Create Task"}
      </button>
    </div>
  );
}