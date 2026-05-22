import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "davegodoit",
    "davegodoit.tail65962b.ts.net",
    "localhost:51030",
    "127.0.0.1:51030",
    "100.65.144.99:51030",
    "davegodoit:51030",
    "davegodoit.tail65962b.ts.net:51030",
  ],
};

export default nextConfig;
