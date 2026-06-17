"use client";

import { useState, useEffect } from "react";

export default function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchTasks = async () => {
    const res = await fetch("/api/tasks", { credentials: "include" });
    const data = await res.json();
    if (res.ok) setTasks(data.tasks || []);
  };

  const fetchUsers = async () => {
    const res = await fetch("/api/users");
    const data = await res.json();
    if (res.ok) setUsers(data.users || []);
  };

  useEffect(() => {
    fetchTasks();
    fetchUsers();
  }, []);

  return {
    tasks,
    setTasks,
    users,
    loading,
    setLoading,
    fetchTasks,
  };
}