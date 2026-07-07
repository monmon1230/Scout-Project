import Sidebar from "@/app/Components/admin/SideBar";


export default function AdminLayout({ children }) {

    const productLinks = [
    { href: "/products", label: " All Products", icon: "📦" },
    { href: "/products/create", label: " Create Product", icon: "➕" },
    { 
      href: "/shopping", 
      label: " Buy Products", 
      icon: "🛒",
      hideFor: ["admin", "owner"] // يتخفي للأدمن والأونر
    },
    { href: "/", label: " Go Back", icon: "🔙" },
  ];

  return (
    <div className="flex  bg-slate-250">
      <Sidebar links={productLinks}
        title="Products Panel" 
        bgImage="/sidebar.png"/>

      <main className="flex-1  bg-gray-100 min-h-screen">
        {children}
      </main>
    </div>
  );
}