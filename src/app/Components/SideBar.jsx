import Link from "next/link";

export default function Sidebar() {
  return (
    <div className="w-64 bg-[url('/sidebar.png')] bg-cover bg-center flex flex-col p-5 m-6">
      <h2 className="text-xl font-bold mt-4 flex justify-center text-yellow-400">Admin Panel</h2>

      <nav className="flex flex-col gap-4 mt-4">
        <Link href="/products" className="hover:text-gray-300">
          📦 Products
        </Link>
        <Link href="/products/create" className="hover:text-gray-300">
          ➕ Create Product
        </Link>
        <Link href={'/shopping'}>
            Buy Products
        </Link>
            <Link href={'/'}>
            Go Back
        </Link>

      </nav>
    </div>
  );
}