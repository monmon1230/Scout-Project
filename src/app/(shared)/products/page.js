"use client";

import { useEffect, useState } from "react";
import Card from "@/app/Components/shared/Card";
import Pagination from "@/app/Components/shared/pagination";

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const limit = 6;

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => setPage(1), 500);
    return () => clearTimeout(t);
  }, [search]);

  // fetch data
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);

      try {
        const res = await fetch(
          `/api/products?page=${page}&limit=${limit}&search=${search}`
        );
        const data = await res.json();

        setProducts(data.products || []);
        setTotalPages(data.totalPages || 1);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [page, search]);

  return (
    <div className="min-h-screen bg-cover bg-center text-white p-6 w-full h-full"  
    style={{backgroundImage: "url('/scoute.png')"}}>
      {/* HEADER */}
      <div className="text-center ">
        <h1 className="text-4xl font-bold">??? Scout Products</h1>
        <p className="text-slate-400 mt-2">Explore gear & equipment</p>
      </div>

      {/* SEARCH */}
      <div className="max-w-xl mx-auto mb-8">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
          className="w-full p-3 rounded-xl bg-slate-800 border border-slate-700"
        />
      </div>

      {/* CONTENT */}
      {loading ? (
        <p className="text-center">Loading...</p>
      ) : products.length === 0 ? (
        <p className="text-center text-slate-400">No products found</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => (
            <Card key={p.id} product={p} />
          ))}
        </div>
      )}

      {/* PAGINATION */}
      {!loading && products.length > 0 && (
        <div className="flex justify-center mt-8">
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
