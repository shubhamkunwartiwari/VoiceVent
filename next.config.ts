import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: [
    "**.run.app",
    "**.a.run.app",
    "**.googleusercontent.com",
    "**.google.com",
    "localhost",
    "127.0.0.1",
  ],
};

export default nextConfig;
