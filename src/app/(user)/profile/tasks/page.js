"use client";

import { useState } from "react";
import TaskForm from "@/app/Components/owner/tasks/taskForm";
import TaskList from "@/app/Components/owner/tasks/TaskList";
import useTasks from "@/app/Components/owner/hooks/useTasks";

export default function TasksPage() {
  const {
    tasks,
    users,
    fetchTasks,
  } = useTasks();

  const [editingTask, setEditingTask] = useState(null);

  const createTask = async (data) => {
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });

    fetchTasks();
  };

  const deleteTask = async (id) => {
    await fetch(`/api/tasks/${id}`, {
      method: "DELETE",
      credentials: "include",
    });

    fetchTasks();
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">

      <h1 className="text-2xl font-bold mb-4">
        Tasks Manager
      </h1>

      <TaskForm
        users={users}
        onSubmit={createTask}
        editingTask={editingTask}
        setEditingTask={setEditingTask}
      />

      <TaskList
        tasks={tasks}
        onDelete={deleteTask}
        onEdit={setEditingTask}
      />

    </div>
  );
}

