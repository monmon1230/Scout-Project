"use client"
import { useState } from "react";
import TaskCard from "./task";


export default function TaskList({ tasks, onDelete, onEdit }) {
  const [visible, setVisible] = useState(5);
  if (!tasks.length) {
    return <p className="text-gray-500">No tasks found</p>;
  }

  return (
    <div className="space-y-3 m-4 p-2">
      {tasks.slice(0, visible).map((task) => (
        <TaskCard 
          key={task.id}
          task={task}
          onDelete={() => onDelete(task.id)}
          onEdit={() => onEdit(task)}
        />
      ))}
    <button
  onClick={() => setVisible((prev) => prev + 5)}
>
  Load More
</button>
    </div>
  );
}