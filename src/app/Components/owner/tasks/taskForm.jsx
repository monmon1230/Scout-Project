import { useState, useEffect } from "react";

export default function TaskForm({ users, onSubmit, editingTask, setEditingTask }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Populate form when editing
  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title || "");
      setDescription(editingTask.description || "");
      setAssignedTo(editingTask.assigned_to || "");
    } else {
      setTitle("");
      setDescription("");
      setAssignedTo("");
    }
  }, [editingTask]);

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) return;

    setSubmitting(true);
    await onSubmit({ title, description, assignedTo });
    setSubmitting(false);
  };

  const handleCancel = () => {
    setEditingTask(null);
    setTitle("");
    setDescription("");
    setAssignedTo("");
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-6 mb-6 shadow-xl">
      <h2 className="text-xl font-bold text-white mb-4">
        {editingTask ? "?? Edit Task" : "? New Task"}
      </h2>

      <input
        className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/50 mb-3 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 transition"
        placeholder="Task Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <textarea
        className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/50 mb-3 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 transition min-h-[80px]"
        placeholder="Task Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      <select
        className="w-full p-3 rounded-xl bg-white/10 border border-white/20 text-white mb-4 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 transition"
        value={assignedTo}
        onChange={(e) => setAssignedTo(e.target.value)}
      >
        <option value="" className="bg-slate-800">Select User</option>
        {users.map((u) => (
          <option key={u.id} value={u.id} className="bg-slate-800">
            {u.name}
          </option>
        ))}
      </select>

      <div className="flex gap-3">
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="flex-1 bg-gradient-to-r from-cyan-500 to-blue-600 text-white px-5 py-3 rounded-xl font-semibold hover:from-cyan-400 hover:to-blue-500 active:scale-[0.98] disabled:opacity-50 transition-all duration-200 cursor-pointer"
        >
          {submitting ? "? Saving..." : editingTask ? "?? Update Task" : "? Create Task"}
        </button>

        {editingTask && (
          <button
            onClick={handleCancel}
            className="px-5 py-3 rounded-xl border border-white/20 text-white/70 hover:text-white hover:bg-white/10 active:scale-[0.98] transition-all duration-200 cursor-pointer"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
