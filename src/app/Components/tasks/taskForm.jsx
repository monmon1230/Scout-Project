import { useState } from "react";

export default function TaskForm({ users, onSubmit, editingTask, setEditingTask }) {
  const [title, setTitle] = useState(editingTask?.title || "");
  const [description, setDescription] = useState(editingTask?.description || "");
  const [assignedTo, setAssignedTo] = useState("");

  const handleSubmit = () => {
    onSubmit({ title, description, assignedTo });

    setTitle("");
    setDescription("");
    setAssignedTo("");
  };

  return (
    <div className="border p-4 rounded-lg bg-white mb-5">

      <input
        className=" border-2 rounded-r-xl bg-black text-white p-2 w-full mb-2"
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <textarea
        className=" border-2 rounded-r-xl bg-black text-white p-2 w-full mb-2"
        placeholder="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      <select
        className=" border-2 rounded-r-xl bg-black text-white p-2 w-full mb-2"
        value={assignedTo}
        onChange={(e) => setAssignedTo(e.target.value)}
      >
        <option value="">Select User</option>
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
      </select>

      <button
        onClick={handleSubmit}
        className="bg-green-600 text-white px-4 py-2 rounded"
      >
        {editingTask ? "Update Task" : "Create Task"}
      </button>

    </div>
  );
}