import { useEffect } from "react";


export default function TaskCard({ task, onDelete, onEdit }) {
useEffect(() => {
  fetch(`/api/tasks/${task.id}/view`, {
    method: "PATCH",
  });
}, [task.id]);
  return (
    <div className="max-w-3xl mx-auto px-4 my-4">
      <div
        className="
          bg-white
          rounded-2xl
          border border-slate-200
          p-5
          shadow-sm

          hover:shadow-xl
          hover:border-slate-300
          hover:-translate-y-1

          transition-all
          duration-300
          ease-out
        "
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          <div className="flex-1">
            <h3 className="text-xl font-bold text-slate-800 break-words">
              {task.title}
            </h3>

            <p className="mt-2 text-slate-500 text-sm leading-relaxed break-words">
              {task.description}
            </p>
          </div>
          

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex items-center gap-2 mb-2">
  
  {!task.is_viewed && (
    <span className="text-xs px-2 py-1 rounded bg-gray-200 text-gray-600">
      New
    </span>
  )}

  {task.is_viewed && !task.is_completed && (
    <span className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-600">
      Viewed
    </span>
  )}

  {task.is_completed && (
    <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-600">
      Completed
    </span>
  )}

</div>
            <button
              onClick={onEdit}
              className="
                px-4 py-2
                rounded-xl
                bg-slate-900
                text-white
                text-sm
                font-medium

                hover:bg-slate-700
                active:scale-95

                transition-all
                duration-200
                cursor-pointer
              "
            >
              Edit
            </button>

            <button
              onClick={onDelete}
              className="  px-4 py-2   rounded-xl   border border-red-200  text-red-600  bg-slate-900  text-sm   font-medium  hover:bg-red-50 hover:border-red-300 active:scale-95   transition-all   duration-200  cursor-pointer
  "
            >
              Delete
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}