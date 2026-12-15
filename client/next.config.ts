import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination:
          process.env.NODE_ENV === "development"
            ? "http://localhost:5000/api/:path*"
            : "https://spinx-server.onrender.com/api/:path*",
        // destination:"http://localhost:5000/api/:path*",
      },
    ];
  },
};

export default nextConfig;