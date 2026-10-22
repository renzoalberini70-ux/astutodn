/** @type {import('next').NextConfig} */
const API = process.env.API_URL || 'http://localhost:8080';

const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  // El front llama a /api/... y Next lo reenvía al backend Java (mismo origen, sin CORS)
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${API}/api/:path*` }];
  },
};

export default nextConfig;
