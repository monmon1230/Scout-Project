import React from 'react'

const formCom = () => {
  return (
     <main className="min-h-screen bg-red-600 relative flex items-center justify-center p-6 overflow-hidden">

      {/* 🌈 Background Glow */}
      <div className="absolute inset-0 -z-10 bg-[#050816]">
        <div className="absolute top-20 left-1/4 w-72 h-72 bg-cyan-500/20 blur-3xl rounded-full"></div>
        <div className="absolute bottom-20 right-1/4 w-72 h-72 bg-emerald-500/20 blur-3xl rounded-full"></div>
        <div className="absolute top-1/2 left-10 w-60 h-60 bg-purple-500/10 blur-3xl rounded-full"></div>
      </div>

      <div className="w-full max-w-2xl space-y-6">

        {/* HEADER */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">
            Tasks Dashboard
          </h1>
          <p className="text-slate-400 text-sm">
            Create & assign tasks to users
          </p>
        </div>

        {/* FORM CARD */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-xl shadow-2xl space-y-5">

          {/* MESSAGE */}
          {message && (
            <p className="text-center text-sm text-slate-300">
              {message}
            </p>
          )}

          {/* Title */}
          <div>
            <label className="text-sm text-slate-300">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full mt-2 px-4 py-3 rounded-2xl bg-slate-900/70 border border-white/10 focus:border-cyan-400 outline-none transition"
              placeholder="Enter task title"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-sm text-slate-300">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full mt-2 px-4 py-3 rounded-2xl bg-slate-900/70 border border-white/10 focus:border-cyan-400 outline-none transition"
              placeholder="Enter task description"
            />
          </div>

          {/* BUTTON */}
          <button
            onClick={handleCreateTask}
            disabled={loading || !title || !description}
            className="w-full py-3 cursor-pointer rounded-2xl font-semibold bg-gradient-to-r from-cyan-500 via-blue-500 to-emerald-500 hover:scale-[1.02] transition disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create Task"}
          </button>

        </div>

      </div>
    </main>
  )
}

export default formCom