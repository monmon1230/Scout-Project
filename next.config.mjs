/** @type {import('next').NextConfig} */
const allowedDevOrigins = [];

if (process.env.NEXT_PUBLIC_APP_URL) {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_APP_URL);
    allowedDevOrigins.push(url.host);
  } catch (error) {
    allowedDevOrigins.push(process.env.NEXT_PUBLIC_APP_URL);
  }
}

const nextConfig = {
  reactCompiler: true,
  allowedDevOrigins,
  images: {
    domains: ["source.unsplash.com"],
  },
};

export default nextConfig;