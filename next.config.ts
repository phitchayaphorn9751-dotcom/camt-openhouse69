import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // หน้ารายชื่อกับหน้าค้นหารวมเป็นหน้าเดียว: /participants
  async redirects() {
    return [
      { source: "/search", destination: "/participants", permanent: false },
      { source: "/admin/participants", destination: "/participants", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
