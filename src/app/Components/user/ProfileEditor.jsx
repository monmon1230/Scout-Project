"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const toBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export default function ProfileEditor({ email, username, profileImage }) {
  const router = useRouter();
  const [name, setName] = useState(username || "");
  const [savedName, setSavedName] = useState(username || "");
  const [profileImageUrl, setProfileImageUrl] = useState(profileImage || "");
  const [previewImage, setPreviewImage] = useState(profileImage || "");
  const [selectedFile, setSelectedFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  const initials = useMemo(() => {
    if (name?.trim()) {
      return name
        .trim()
        .split(" ")
        .filter(Boolean)
        .map((part) => part[0].toUpperCase())
        .slice(0, 2)
        .join("");
    }

    return email?.charAt(0).toUpperCase() || "U";
  }, [email, name]);

  const dirty =
    name.trim() !== savedName.trim() || selectedFile !== null;

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setStatus({ type: "error", message: "Please choose an image file." });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setStatus({
        type: "error",
        message: "Image must be smaller than 5MB.",
      });
      return;
    }

    try {
      const dataUrl = await toBase64(file);
      setPreviewImage(dataUrl);
      setSelectedFile(file);
      setStatus(null);
    } catch (error) {
      setStatus({
        type: "error",
        message: "Unable to preview the image. Try a different file.",
      });
    }
  };

  const handleCancel = () => {
    setName(savedName);
    setSelectedFile(null);
    setPreviewImage(profileImageUrl || "");
    setStatus(null);
  };

  const handleSave = async () => {
    if (!dirty) {
      setStatus({ type: "info", message: "No changes to save." });
      return;
    }

    if (!name.trim()) {
      setStatus({ type: "error", message: "Name cannot be empty." });
      return;
    }

    setSaving(true);
    setStatus(null);

    try {
      const body = {
        email,
        name: name.trim(),
      };

      if (selectedFile && previewImage) {
        body.image = previewImage;
      }

      const response = await fetch("/api/profile-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Save failed.");
      }

      setSavedName(name.trim());
      setSelectedFile(null);
      if (body.image) {
        setProfileImageUrl(previewImage);
      }
      setStatus({ type: "success", message: data.message || "Saved successfully." });
      
      // تحديث localStorage بالبيانات الجديدة
      const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
      const updatedUser = {
        ...storedUser,
        name: name.trim(),
        username: name.trim(),
        profile_image: body.image ? previewImage : storedUser.profile_image,
      };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      
      // تحديث البيانات من الـ server بدون refresh
      router.refresh();
    } catch (error) {
      setStatus({ type: "error", message: error.message || "Save failed." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900/70 p-6 shadow-2xl backdrop-blur-xl sm:p-8 ">

      <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-cyan-300/80">
            Profile settings
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">
            Customize your profile
          </h1>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            onClick={handleCancel}
            disabled={!dirty || saving}
            className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="rounded-2xl bg-gradient-to-r from-emerald-500 to-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-5 text-center shadow-inner shadow-black/20">
          <div className="relative mx-auto mb-5 h-40 w-40 overflow-hidden rounded-full border-4 border-white/10 bg-slate-800 text-5xl font-bold text-white shadow-2xl">
            {previewImage ? (
              <img
                src={previewImage}
                alt="Profile preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid h-full w-full place-items-center bg-slate-900 text-5xl text-white/90">
                {initials}
              </div>
            )}
          </div>

          <label className="mx-auto flex max-w-xs cursor-pointer items-center justify-center gap-3 rounded-2xl border border-dashed border-white/20 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-white/40 hover:bg-white/10">
            <span>Select image</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <p className="mt-4 text-xs text-slate-400">
            Choose any device image. JPG, PNG, and SVG are supported.
          </p>

          {selectedFile ? (
            <p className="mt-3 text-sm text-slate-300">
              Selected: <span className="font-semibold text-white">{selectedFile.name}</span>
            </p>
          ) : null}
        </div>

        <div className="space-y-6 rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-inner shadow-black/20">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-300">
                Name
              </label>
              <input
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setStatus(null);
                }}
                className="w-full rounded-2xl border border-white/10 bg-slate-900/90 px-4 py-3 text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                placeholder="Your display name"
              />
            </div>

            <div className="space-y-2 w-full">
              <label className="text-sm font-medium text-slate-300">
                Email address
              </label>
            <div
                className="w-full rounded-2xl border border-white/10 bg-slate-900/90 px-4 py-3 text-sm text-slate-300 truncate"
                title={email}>
            {email}
        </div>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-4 text-sm text-slate-300">
            <p className="font-semibold text-white">Profile preview</p>
            <p className="mt-2 text-slate-400">
              Any new name or image will be shown after save. Use cancel to discard changes.
            </p>
          </div>

          {status ? (
            <div
              className={`rounded-2xl border px-4 py-3 text-sm ${
                status.type === "error"
                  ? "border-red-500/30 bg-red-500/10 text-red-200"
                  : status.type === "success"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-100"
                  : "border-slate-500/20 bg-slate-900/70 text-slate-200"
              }`}
            >
              {status.message}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
