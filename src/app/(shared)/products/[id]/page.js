import db from "@/lib/db";
import Image from "next/image";

export default async function ProductPage({ params }) {
  const { id } = params;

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

    if (!product) return <div>Product not found</div>;

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white flex flex-col">
        
        <div className="w-[350px] bg-slate-800 rounded-2xl p-5 text-center shadow-lg">

          <h1 className="text-2xl font-bold">{product.name}</h1>

          {product.image && (
            <Image
              src={product.image}
              width={400}
              height={250}
              className="mt-3 rounded-xl"
              alt={product.name}
            />
          )}

          <p className="text-slate-300 mt-3">
            {product.description || "No description available"}
          </p>

          <p className="text-emerald-400 text-xl font-bold mt-2">
            ${product.price}
          </p>

          <button className="mt-4 w-full cursor-pointer bg-emerald-500 hover:bg-emerald-600 py-2 rounded-lg font-bold">
            Buy
          </button>

        </div>

        <div className="mt-4 text-white font-bold text-center">
          <p className="text-xxl font-bold text-black bg-white px-3 py-1 rounded">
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