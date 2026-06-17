import Sidebar from "@/app/Components/admin/SideBar";


export default function AdminLayout({ children }) {
  return (
    <div className="flex ">
      <Sidebar />

      <main className="flex-1  bg-gray-100 min-h-screen">
        {children}
      </main>
    </div>
  );
}