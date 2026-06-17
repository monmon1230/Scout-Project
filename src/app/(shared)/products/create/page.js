"use client";

import React, { useState } from "react";

const CreateProduct = () => {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [image, setImage] = useState(null);
  const [category,setCategory]=useState('')
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    setError("");

    if (!name || !price || !image || !title) {
      setError("Please fill all fields");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("image", image);
      formData.append("name", name);
      formData.append("price", price);
      formData.append("title", title);
      formData.append("category", category);

     const res = await fetch("/api/products", {
     method: "POST",
     body: formData,
     credentials: "include",
     cache: "no-store", // 🔥 مهم أحيانًا مع auth
});

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Upload failed");
      }

      const data = await res.json();
      console.log("SUCCESS:", data);

      // reset form after success
      setName("");
      setPrice("");
      setTitle("");
      setImage(null);
      setPreview(null);
    } catch (err) {
      console.log(err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-blue-400 p-6">

      <div className="w-full max-w-md bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl p-6">

        <h1 className="text-2xl font-bold text-black text-center mb-2">
          Create Product
        </h1>

        {/* ERROR */}
        {error && (
          <p className="text-red-400 text-sm mb-3 text-center">
            {error}
          </p>
        )}

        {/* IMAGE UPLOAD */}
        <label className="block mb-4 cursor-pointer ">
          <div className="border-2 border-dashed border-white/30 rounded-xl p-4 text-center hover:border-cyan-400 transition">
            <p className="text-black  text-sm border-2 border-white font-bold   ">Upload Product Image</p>

            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden bg-amber-700 border-2 border-black"
            />
          </div>
        </label>

        {/* PREVIEW */}
        {preview && (
           
          <img
            src={preview}
            alt="preview"
            className="w-full h-40 object-cover rounded-lg mb-4 border border-white/20"
          />
          
        )}
        <div className="bg-black text-yellow-400 rounded-2xl gap-4 m-2 p-2 border-4 border-red-500">
        {/* INPUTS */}
        <div className="  gap-4 h-400">

          <input
            className="w-full p-3 mt-2  rounded-xl bg-white/10 text-white border border-white/20"
            placeholder="Product Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <input
            className="w-full p-3 rounded-xl mt-2  bg-white/10 text-white border border-white/20"
            placeholder="Product Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <input
            className="w-full p-3 rounded-xl mt-2  bg-white/10 text-white gap-2 border border-white/20"
            placeholder="Price"
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
          
          <input
            className="w-full p-3 rounded-xl mt-2  bg-white/10 text-white border border-white/20"
            placeholder="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />


        </div>

        {/* BUTTON */}
        <button
          onClick={handleUpload}
          disabled={loading}
          className="w-full mt-5 p-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold hover:scale-[1.02] transition disabled:opacity-50"
        >
          {loading ? "Uploading..." : "Create Product"}
        </button>
        </div>

      </div>
    </div>
  );
};

export default CreateProduct;