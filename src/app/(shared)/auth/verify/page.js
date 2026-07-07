import React, { Suspense } from "react";
import VerifyClient from "./VerifyClient";

export default function VerifyPage() {
  return (
    <div
      className="min-h-screen flex items-center justify-center bg-cover bg-center p-4 relative"
      style={{ backgroundImage: "url('/scoute.png')" }}
    >
      {/* dark overlay for better readability */}
      <div className="absolute inset-0 bg-black/50" />

      {/* content layer */}
      <div className="relative z-10 w-full flex justify-center">
        <Suspense fallback={<p className="text-white text-center">Loading verification...</p>}>
          <VerifyClient />
        </Suspense>
      </div>
    </div>
  );
}
