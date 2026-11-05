import type { Metadata, Viewport } from "next";
import { Inter, Orbitron, Sarabun } from "next/font/google";
import "./globals.css";
import { LangProvider } from "@/components/LangProvider";
import Toaster from "@/components/Toaster";
import { getLang } from "@/lib/i18n-server";

// ไทย: Sarabun / อังกฤษ: Inter (ตามเว็บ CAMT Workshop)
// Inter โหลดเฉพาะชุดอักษรละติน ตัวอักษรไทยจึงตกไปใช้ Sarabun
const sarabun = Sarabun({
  variable: "--font-sarabun",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});
const orbitron = Orbitron({ variable: "--font-orbitron", subsets: ["latin"], weight: ["600", "700", "800", "900"], display: "swap" });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "CAMT Nextopia",
  description: "ระบบลงทะเบียนและเช็คอิน CAMT Nextopia",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ff7a00",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLang();
  return (
    <html lang={lang} suppressHydrationWarning className={`${sarabun.variable} ${inter.variable} ${orbitron.variable} h-full antialiased`}>
      <head>
        {/* ตั้งธีมก่อนวาดหน้าจอ กันภาพกะพริบ: ใช้ค่าที่เคยเลือก ไม่มีค่า = โหมดมืด (ธีม Nextopia) */}
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('oh_theme');if(!t)t='dark';document.documentElement.dataset.theme=t}catch(e){}" }} />
      </head>
      <body className="min-h-full flex flex-col"><LangProvider lang={lang}>{children}<Toaster /></LangProvider></body>
    </html>
  );
}
