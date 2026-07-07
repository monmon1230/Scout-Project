"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";

export default function EditTravelPage() {
  const router = useRouter();
  const { id } = useParams();

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    destination: "",
    price: "",
    total_seats: "",
    start_date: "",
    end_date: "",
    images: [],
  });

  // جلب بيانات الرحلة القديمة
  useEffect(() => {
    const fetchTravel = async () => {
      try {
        const res = await fetch(`/api/travels/${id}`);
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Failed to fetch travel");
        }

        setFormData({
          title: data.travel.title || "",
          description: data.travel.description || "",
          destination: data.travel.location || "",
          price: data.travel.price || "",
          total_seats: data.travel.total_seats || "",
          start_date: data.travel.start_date?.split("T")[0] || "",
          end_date: data.travel.end_date?.split("T")[0] || "",
          images: data.travel.images || [],
        });
      } catch (error) {
        alert(error.message);
      } finally {
        setFetching(false);
      }
    };

    if (id) fetchTravel();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files).map((file) => file.name);
console.log(formData.images);
console.log(formData.images.length);
    setFormData((prev) => ({
      ...prev,
      images: files,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);

    try {
      const payload = {
        ...formData,
        price: Number(formData.price),
        total_seats: Number(formData.total_seats),
      };

      const res = await fetch(`/api/travels/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to update travel");
      }

      alert("Travel updated successfully");

      router.push("/travels");
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return <p className="text-center mt-10">Loading...</p>;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl bg-white shadow-xl rounded-2xl p-8 space-y-5"
      >
        <h1 className="text-3xl font-bold text-center text-gray-800">
          Edit Travel ✈️
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            name="title"
            placeholder="Travel Title"
            value={formData.title}
            onChange={handleChange}
            className="border rounded-lg p-3"
            required
          />

          <input
            type="text"
            name="destination"
            placeholder="Destination"
            value={formData.destination}
            onChange={handleChange}
            className="border rounded-lg p-3"
            required
          />

          <input
            type="number"
            name="price"
            placeholder="Price"
            min="1"
            value={formData.price}
            onChange={handleChange}
            className="border rounded-lg p-3"
            required
          />

          <input
            type="number"
            name="total_seats"
            placeholder="Total Seats"
            min="1"
            value={formData.total_seats}
            onChange={handleChange}
            className="border rounded-lg p-3"
            required
          />

          <input
            type="date"
            name="start_date"
            value={formData.start_date}
            onChange={handleChange}
            className="border rounded-lg p-3"
            required
          />

          <input
            type="date"
            name="end_date"
            value={formData.end_date}
            onChange={handleChange}
            className="border rounded-lg p-3"
            required
          />
        </div>

        <textarea
          name="description"
          placeholder="Travel Description..."
          value={formData.description}
          onChange={handleChange}
          rows="4"
          className="w-full border rounded-lg p-3"
          required
        />

        {formData.images.length > 0 && (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
    {formData.images.map((img, index) => (
      <div key={index} className="relative">
         <img
         src={`/${img}`}
         alt={`travel-${index}`}
         className="w-full h-28 object-cover rounded-lg border"
/>
      </div>
    ))}
  </div>
)}

        <input
          type="file"
          multiple
          accept="image/*"
          onChange={handleImageChange}
          className="w-full border rounded-lg p-3"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg transition"
        >
          {loading ? "Updating..." : "Update Travel"}
        </button>
      </form>
    </div>
  );
}