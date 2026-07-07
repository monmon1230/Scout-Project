import { useState } from "react";

export default function TaskCard({
  task,
  role,
  userId,
  users, 
  onEdit,
  onDelete,
  onAssignUser, 
  onSubmitSolution,
}) {
  const [selectedUser, setSelectedUser] = useState("");
  const [assigning, setAssigning] = useState(false);

  // 1. معالجة النصوص وتحديد الصلاحيات
  const currentRole = String(role || "").toLowerCase().trim();
  const isOwner = currentRole === "owner";
  const currentTaskId = task?.id || task?.task_id;

  const taskCreatorId = task?.created_by && typeof task.created_by === "object" 
    ? String(task.created_by.id) 
    : String(task.created_by || "");
    
  const currentUserId = String(userId || "");
  const isAdminCreator = currentRole === "admin" && taskCreatorId === currentUserId;

  const canManage = isOwner || isAdminCreator;
  const isUser = currentRole === "user";

  const creatorName = task?.creator_name || task?.created_by_name || "Unknown Admin";
  const solvedCount = Number(task?.solved_count || task?.completed_count || 0);
  const notSolvedCount = Number(task?.not_solved_count || 0);
  const totalAssigned = Number(task?.total_assigned_users || task?.assigned_users_count || 0);

  const handleAssignClick = async () => {
    if (!selectedUser || assigning || !onAssignUser || !currentTaskId) return;
    try {
      setAssigning(true);
      await onAssignUser(currentTaskId, selectedUser);
      setSelectedUser(""); 
    } catch (error) {
      console.error("Assigning error:", error);
    } finally {
      setAssigning(false);
    }
  };

  return (
    // 1. تم تصغير الحجم الأقصى من 4xl إلى 2xl ليكون ملموماً ومناسباً للـ Dashboard
    <div className="max-w-2xl mx-auto p-3">
      <div className="bg-white rounded-xl shadow-sm p-5 space-y-4 text-black border border-gray-100 hover:shadow-md transition-shadow duration-200">

        {/* HEADER SECTION */}
        <div className="flex justify-between items-start gap-4">
          <div>
            <h2 className="text-lg font-bold text-gray-800 leading-snug">{task?.title || "No Title"}</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              By: <span className="font-medium text-gray-600">{creatorName}</span>
            </p>
          </div>
          <span className="bg-blue-50 text-blue-600 text-[11px] font-semibold px-2.5 py-1 rounded-md whitespace-nowrap">
            Targets: {totalAssigned}
          </span>
        </div>

        {/* MANAGEMENT STATS PANEL */}
{canManage && (
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

    {/* Solved */}
    <div className="relative overflow-hidden rounded-2xl bg-white border border-green-100 shadow-sm p-4 hover:shadow-md transition">

      <div className="absolute top-0 left-0 w-1 h-full bg-green-500 rounded-l-2xl" />

      <p className="text-xs text-gray-500 font-medium">
        Solved
      </p>

      <div className="mt-2 flex items-end justify-between">
        <h2 className="text-3xl font-bold text-green-600">
          {solvedCount}
        </h2>
        <span className="text-xs text-green-500 font-medium">
          completed
        </span>
      </div>

    </div>

    {/* Pending */}
    <div className="relative overflow-hidden rounded-2xl bg-white border border-amber-100 shadow-sm p-4 hover:shadow-md transition">

      <div className="absolute top-0 left-0 w-1 h-full bg-amber-500 rounded-l-2xl" />

      <p className="text-xs text-gray-500 font-medium">
        Pending
      </p>

      <div className="mt-2 flex items-end justify-between">
        <h2 className="text-3xl font-bold text-amber-700">
          {notSolvedCount}
        </h2>
        <span className="text-xs text-red-500 font-medium">
          waiting
        </span>
      </div>

    </div>

    {/* Progress */}
    <div className="relative overflow-hidden rounded-2xl bg-white border border-blue-100 shadow-sm p-4 hover:shadow-md transition">

      <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 rounded-l-2xl" />

      <p className="text-xs text-gray-500 font-medium">
        Progress
      </p>

      <div className="mt-2 flex items-end justify-between">
        <h2 className="text-3xl font-bold text-blue-500">
          {totalAssigned > 0
            ? `${Math.round((solvedCount / totalAssigned) * 100)}%`
            : "0%"}
        </h2>

        <span className="text-xs text-blue-500 font-medium">
          overall
        </span>
      </div>

    </div>

  </div>
)}
        {/* ASSIGN USER SECTION */}
{canManage && (
  <div className="space-y-3">


    {/* 2. الـ Assign: سطر واحد نحيف بدون تعقيد السهم المطلق والـ Wrapper الكبيرة */}
    <div className="flex gap-2 bg-gray-50 border border-gray-200/60 rounded-lg p-1">
      <select
        value={selectedUser}
        onChange={(e) => setSelectedUser(e.target.value)}
        className="flex-1 bg-transparent text-xs text-gray-600 p-1.5 focus:outline-none cursor-pointer"
      >
        <option value="">Assign to user...</option>
        {(users || [])
          .filter((u) => String(u.id) !== currentUserId)
          .map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.role})
            </option>
          ))}
      </select>
      
      <button
        disabled={!selectedUser || assigning}
        onClick={handleAssignClick}
        className="bg-gray-900 hover:bg-black text-white text-[11px] font-medium px-3 py-1.5 rounded-md disabled:bg-gray-200 disabled:text-gray-400 transition"
      >
        {assigning ? "..." : "Assign"}
      </button>
    </div>
  </div>
)}

        {/* REGULAR USER DETAILS */}
        {isUser && (
          <div className="space-y-3 pt-1">
            <p className="text-gray-600 text-sm leading-relaxed bg-gray-50 p-3 rounded-lg border border-gray-100">
              {task?.description}
            </p>
            <button
              onClick={() => onSubmitSolution && onSubmitSolution(currentTaskId)}
              className="w-full py-2 bg-green-600 hover:bg-green-700 text-white font-medium text-xs rounded-lg transition shadow-sm"
            >
              Submit Solution
            </button>
          </div>
        )}

        {/* ACTION BUTTONS */}
        {canManage && (
          <div className="flex gap-2 pt-1 justify-end border-t border-gray-50">
            <button
              onClick={onEdit}
              className="px-3 py-1.5 text-xs font-medium bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-md border border-gray-200 transition-colors"
            >
              Edit
            </button>
            <button
              onClick={onDelete}
              className="px-3 py-1.5 text-xs font-medium bg-red-50 hover:bg-red-100 text-red-600 rounded-md border border-red-100 transition-colors"
            >
              Delete
            </button>
          </div>
        )}

      </div>
    </div>
  );
}