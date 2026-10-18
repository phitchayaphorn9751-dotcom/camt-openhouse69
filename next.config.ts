import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // เก็บหน้าที่เปิดแล้ว/โหลดล่วงหน้าไว้ในเบราว์เซอร์ 30 วินาที สลับเมนูไปมาจึงไม่ต้องรอเซิร์ฟเวอร์ทุกครั้ง
  experimental: { staleTimes: { dynamic: 30, static: 30 } },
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
