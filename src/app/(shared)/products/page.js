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

  const [role, setRole] = useState(null);
  const [userId, setUserId] = useState(null);

  const limit = 6;

  // =========================
  // SEARCH DEBOUNCE
  // =========================
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
    }, 500);

    return () => clearTimeout(t);
  }, [search]);

  // =========================
  // FETCH USER
  // =========================
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch("/api/me", {
          credentials: "include",
        });

        const data = await res.json();

        if (!res.ok) {
          setRole("guest");
          setUserId(null);
          return;
        }

        setRole(data.role || "guest");
        setUserId(data.id || null);
      } catch (err) {
        console.error("ME ERROR:", err);
      }
    };

    fetchUser();
  }, []);

  // =========================
  // FETCH PRODUCTS
  // =========================
  const fetchProducts = async () => {
    setLoading(true);

    try {
      const res = await fetch(
        `/api/products?page=${page}&limit=${limit}&search=${search}`
      );

      const data = await res.json();
      console.log(data.products);

      setProducts(data.products || []);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [page, search]);

  return (
    <div className="min-h-screen flex bg-slate-400">
      <div className="flex-1 text-white p-6 overflow-y-auto">

        {/* HEADER */}
        <h1 className="text-3xl font-bold text-center">
          Scout Products
        </h1>

        {/* SEARCH */}
        <div className="max-w-xl mx-auto my-6">
          <input
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            placeholder="Search..."
            className="w-full p-3 rounded bg-slate-800 text-white"
          />
        </div>

        {/* USER LOADING */}
        {role === null || userId === null ? (
          <p className="text-center">
            Loading user...
          </p>
        ) : (
          <>
            {/* PRODUCTS */}
            {loading ? (
              <p className="text-center">
                Loading...
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 bg-slate-400">
                {products.map((product) => (
                  <Card
                    key={product.id}
                    item={product}
                    type="product"
                    role={role}
                    userId={userId}
                    refreshData={fetchProducts}
                    fields={[
                      {
                        label: "Name",
                        value: product.name,
                      },
                      {
                        label: "Price",
                        value: `${product.price} EGP`,
                      },
                      {
                        label: "Rating",
                        value: `⭐ ${Number(
                          product.avg_rating || 0
                        ).toFixed(1)}`,
                      },
                      {
                        label: "Reviews",
                        value:
                          product.total_ratings || 0,
                      },
                    ]}
                  />
                ))}
              </div>
            )}

            {/* PAGINATION */}
            {!loading &&
              products.length > 0 && (
                <div className="flex justify-center mt-8">
                  <Pagination
                    page={page}
                    totalPages={totalPages}
                    onPageChange={setPage}
                  />
                </div>
              )}
          </>
        )}
      </div>
    </div>
  );
}