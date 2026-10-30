import type { Metadata, Viewport } from "next";
import { Inter, Sarabun } from "next/font/google";
import "./globals.css";
import BackgroundFX from "@/components/BackgroundFX";
import Toaster from "@/components/Toaster";

// ไทย: Sarabun / อังกฤษ: Inter (ตามเว็บ CAMT Workshop)
// Inter โหลดเฉพาะชุดอักษรละติน ตัวอักษรไทยจึงตกไปใช้ Sarabun
const sarabun = Sarabun({
  variable: "--font-sarabun",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "CAMT Nextopia",
  description: "ระบบลงทะเบียนและเช็คอิน CAMT Nextopia",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f15a24",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" suppressHydrationWarning className={`${sarabun.variable} ${inter.variable} h-full antialiased`}>
      <head>
        {/* ตั้งธีมก่อนวาดหน้าจอ กันภาพกะพริบ: ใช้ค่าที่เคยเลือก ไม่มีค่า = โหมดมืด (ธีมหลักตามโปสเตอร์) */}
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('oh_theme');if(!t)t='dark';document.documentElement.dataset.theme=t}catch(e){}" }} />
      </head>
      <body className="min-h-full flex flex-col"><BackgroundFX />{children}<Toaster /></body>
    </html>
  );
}
