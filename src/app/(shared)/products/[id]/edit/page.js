"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

export default function EditProductPage() {
  const { id } = useParams();
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    title: "",
    description: "",
    price: "",
    category: "",
    image: "",
  });

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");

  /* ======================
     FETCH PRODUCT
  ====================== */
  useEffect(() => {
    if (!id) return;

    const fetchProduct = async () => {
      try {
        setFetching(true);

        const res = await fetch(`/api/products/${id}`, {
          credentials: "include",
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Failed to load product");
        }

        setForm({
          name: data.name || "",
          title: data.title || "",
          description: data.description || "",
          price: data.price || "",
          category: data.category || "",
          image: data.image || "",
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setFetching(false);
      }
    };

    fetchProduct();
  }, [id]);

  /* ======================
     HANDLE CHANGE
  ====================== */
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /* ======================
     UPDATE PRODUCT
  ====================== */
  const handleUpdate = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      console.log(data);

      if (!res.ok) {
        throw new Error(data.message || "Update failed");
      }

      alert("Updated successfully ✅");
      router.push("/products");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ======================
     LOADING
  ====================== */
  if (fetching) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white bg-slate-900">
        Loading product...
      </div>
    );
  }

  /* ======================
     UI
  ====================== */
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 p-4">
      <div className="bg-slate-800 p-6 rounded-xl w-full max-w-md text-white">
        <h1 className="text-xl font-bold mb-4">Edit Product</h1>

        {error && (
          <p className="text-red-400 mb-3">{error}</p>
        )}

        {/* NAME */}
        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="Name"
          className="w-full p-2 mb-2 bg-slate-700 rounded"
        />

        {/* TITLE */}
        <input
          name="title"
          value={form.title}
          onChange={handleChange}
          placeholder="Title"
          className="w-full p-2 mb-2 bg-slate-700 rounded"
        />

        {/* DESCRIPTION */}
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          placeholder="Description"
          className="w-full p-2 mb-2 bg-slate-700 rounded"
        />

        {/* PRICE */}
        <input
          name="price"
          value={form.price}
          onChange={handleChange}
          placeholder="Price"
          className="w-full p-2 mb-2 bg-slate-700 rounded"
        />

        {/* CATEGORY */}
        <input
          name="category"
          value={form.category}
          onChange={handleChange}
          placeholder="Category"
          className="w-full p-2 mb-2 bg-slate-700 rounded"
        />

        {/* IMAGE URL */}
        <input
          name="image"
          value={form.image}
          onChange={handleChange}
          placeholder="Image URL"
          className="w-full p-2 mb-4 bg-slate-700 rounded"
        />

        {/* IMAGE PREVIEW */}
        {form.image && (
          <img
            src={form.image}
            alt="preview"
            className="w-full h-48 object-cover rounded mb-4"
          />
        )}

        {/* BUTTON */}
        <button
          onClick={handleUpdate}
          disabled={loading}
          className="w-full bg-blue-600 p-2 rounded hover:bg-blue-700"
        >
          {loading ? "Updating..." : "Update Product"}
        </button>
      </div>
    </div>
  );
}