"use client";

import { useParams } from "next/navigation";
import React, { useEffect, useState } from "react";

const EditPage = () => {
  const params = useParams();
  const id = params?.id;

  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [preview, setPreview] = useState("");
  const [image, setImage] = useState(null); // ✅ FIX
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // =====================
  // FETCH PRODUCT DATA
  // =====================
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await fetch(`/api/products/${id}`);

        if (!res.ok) {
          throw new Error("Failed to fetch product");
        }

        const data = await res.json();

        setName(data.name);
        setTitle(data.title);
        setPrice(data.price);
        setCategory(data.category);
        setPreview(data.image);
      } catch (err) {
        setError(err.message);
      }
    };

    if (id) fetchProduct();
  }, [id]);

  // =====================
  // IMAGE CHANGE
  // =====================
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  // =====================
  // UPDATE PRODUCT
  // =====================
  const handleUpdate = async () => {
    setError("");

    if (!name || !price || !title || !category) {
      setError("Please fill all fields");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();

      formData.append("name", name);
      formData.append("price", price);
      formData.append("title", title);
      formData.append("category", category);

      // الصورة اختيارية
      if (image) {
        formData.append("image", image);
      }

      const res = await fetch(`/api/products/${id}`, {
        method: "PUT",
        body: formData,
        credentials: "include",
        cache: "no-store",
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Update failed");
      }

      const data = await res.json();
      console.log("UPDATED:", data);

    } catch (err) {
      console.log(err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };
 

  return (
    <div className="text-black font-bold">
      <div className="min-h-screen flex items-center justify-center bg-blue-400 p-6">
        <div className="w-full max-w-md bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl p-6">

          <h1 className="text-2xl font-bold text-black text-center mb-2">
            Update Product
          </h1>

          {error && (
            <p className="text-red-400 text-sm mb-3 text-center">
              {error}
            </p>
          )}

          {/* IMAGE */}
          <label className="block mb-4 cursor-pointer">
            <div className="border-2 border-dashed border-white/30 rounded-xl p-4 text-center">
              <p>Upload Product Image</p>

              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
            </div>
          </label>

          {preview && (
            <img
              src={preview}
              className="w-full h-40 object-cover rounded-lg mb-4"
            />
          )}

          {/* INPUTS */}
          <div className="  felx flex-col items-center gap-6">
          <input className="bg-black text-white" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="bg-black text-white" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input className="bg-black text-white" value={price} onChange={(e) => setPrice(e.target.value)} />
          <input className="bg-black text-white" value={category} onChange={(e) => setCategory(e.target.value)} />
          </div>
          {/* BUTTON */}
          <button
            onClick={handleUpdate}
            disabled={loading}
            className="w-full mt-5 p-3 rounded-xl bg-blue-600 text-white"
          >
            {loading ? "Updating..." : "Update Product"}
          </button>

        </div>
      </div>
    </div>
  );
};

export default EditPage;