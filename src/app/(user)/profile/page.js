
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import pool from "@/lib/db";
import ProfileEditor from "@/app/Components/user/ProfileEditor";
import Stats from "@/app/Components/user/Stats"
import Link from "next/link";



export default async function ProfilePage() {
  // ? cookies (Next.js 16 safe)
  const cookieStore = await cookies();
  const token = cookieStore.get("token");

  if (!token) {
    redirect("/login");
  }

  let decoded;

  try {
    decoded = jwt.verify(
      token.value,
      process.env.JWT_SECRET || "secret"
    );
  } catch (error) {
    redirect("/login");
  }



  // ? Get user
  const result = await pool.query(
    `
      SELECT 
        id,
        email,
        name,
        role,
        profile_image,
        is_verified AS verified
      FROM users
      WHERE email = $1
      LIMIT 1
    `,
    [decoded.email]
  );

    if (!decoded?.email) {
    redirect("/login");
  }
  const user = result.rows?.[0];

  // ? safety check
  if (!user) {
    redirect("/login");
  }

  // ? not verified
  if (!user.verified) {
    redirect("/auth/verify");
  }


return (
  <main className="min-h-screen text-white overflow-hidden bg-slate-950 relative">
    {/* Background */}
    <div className="absolute inset-0 -z-10 overflow-hidden bg-[#050816]">
      <div className="absolute top-10 left-1/3 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="absolute bottom-10 right-10 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
      
      <div className="absolute top-1/2 left-10 h-60 w-60 rounded-full bg-purple-500/10 blur-3xl" />
      
    </div>

    <div className="mx-auto max-w-6xl px-4 py-8">

      {/* TOP BAR */}
      <div className="flex items-center justify-between mb-8">
        <Link href={'/'}
         className="
text-3xl
p-2
border-2
border-white
text-bold 
text-white
rounded-lg
cursor-pointer
font-bold
tracking-wide

bg-clip-text
text-transparent
hover:scale-105
hover:border-cyan-400
hover:text-cyan-400
transition-all
duration-300
">
           Scout Team Main Page
        </Link>
      </div>

      {/* HERO CARD */}
      <section className="rounded-3xl border border-white/10  p-6 backdrop-blur-xl flex items-center justify-between shadow-xl">

        <div>
          <h2 className="text-3xl font-bold mt-2 text-white">
            {user.name || user.email}
          </h2>

          <p className="text-sm text-slate-400 mt-1">
            {user.email}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-2xl  flex items-center justify-center font-bold text-xl shadow-lg">
               <img src={user.profile_image} alt={user.name || "Profile"} className='h-16 w-16 rounded-full'/>
          </div>

          <div>
            <p className="text-xs text-slate-400">
              Status
            </p>

            <p className="text-emerald-400 font-semibold">
              {user.verified ? "Active" : "Pending"}
            </p>
          </div>
        </div>

      </section>

      {/* STATS */}
      <div className="border border-cyan-500/20 rounded-3xl p-6 mt-6 backdrop-blur-xl shadow-xl">
        <Stats />
      </div>

      {/* OWNER DASHBOARD (visible only to owners) */}
      {user.role === 'owner' && (
        <div className="border border-yellow-500/30 rounded-3xl p-6 mt-6 backdrop-blur-xl shadow-xl bg-white/3">
          <h3 className="text-xl font-semibold mb-3">Owner Dashboard</h3>
          <p className="text-sm text-slate-300 mb-4">Quick links and owner management tools.</p>
          <div className="flex gap-3">
            <Link href="/travels/create" className="px-4 py-2 bg-yellow-500 text-black rounded">Create Travel</Link>
            <Link href="/admin-users" className="px-4 py-2 bg-purple-600 text-white rounded">Manage Users</Link>
          </div>
        </div>
      )}

      {/* MAIN GRID */}
      <div className="flex flex-col justify-center gap-6 mt-6">

        {/* PROFILE EDITOR */}
        <div className="flex flex-col justify-center bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-xl shadow-xl">
          <ProfileEditor
            userId={user.id}
            email={user.email}
            username={user.username}
            profileImage={user.profile_image}
          />
        </div>

        {/* ACTIVITY */}
        {/* <aside className="space-y-4 rounded-3xl border border-white/10 bg-slate-900/70 p-6 backdrop-blur-xl shadow-xl">
          <Activity />
        </aside> */}

      </div>

    </div>
  </main>
);
}
