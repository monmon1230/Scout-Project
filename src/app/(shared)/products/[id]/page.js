import db from "@/lib/db";
import Image from "next/image";

export default async function ProductPage({ params }) {
  const { id } = await params;

  const productId = Number(id);

  if (!id || isNaN(productId)) {
    return <div>Invalid product</div>;
  }

  try {
    const { rows } = await db.query(
      "SELECT * FROM products WHERE id = $1",
      [productId]
    );

    const product = rows[0];

    if (!product) {
      return <div>Product not found</div>;
    }

    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 text-white p-6">

        <div className="w-[350px] bg-slate-800 rounded-2xl p-5 text-center shadow-lg">

          <h1 className="text-2xl font-bold">
            {product.name}
          </h1>

          {product.image && (
            <div className="relative w-full h-60 mt-4">
              <Image
                src={product.image}
                fill
                className="rounded-xl object-cover"
                alt={product.name}
              />
            </div>
          )}

          <p className="text-slate-300 mt-4">
            {product.description || "No description available"}
          </p>

          <p className="text-emerald-400 text-xl font-bold mt-3">
            ${Number(product.price).toFixed(2)}
          </p>

          <button className="mt-4 w-full cursor-pointer bg-emerald-500 hover:bg-emerald-600 py-2 rounded-lg font-bold transition">
            Buy
          </button>
        </div>

        <div className="mt-4 text-center">
          <p className="text-xl font-bold text-black bg-white px-3 py-1 rounded">
            Mina
          </p>
        </div>
      </div>
    );
  } catch (error) {
    console.error(error);
    return <div>Database error</div>;
  }
}