import type { Metadata, Viewport } from "next";
import { Anuphan, Bai_Jamjuree, Sarabun } from "next/font/google";
import "./globals.css";

// ไทย: Sarabun (ตามเว็บ CAMT Digital Contest) / อังกฤษ: Anuphan + Bai Jamjuree (ตามเว็บ Link Bio)
// Anuphan โหลดเฉพาะชุดอักษรละติน ตัวอักษรไทยจึงตกไปใช้ Sarabun
const sarabun = Sarabun({
  variable: "--font-sarabun",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});
const anuphan = Anuphan({ variable: "--font-anuphan", subsets: ["latin"] });
const bai = Bai_Jamjuree({ variable: "--font-bai", subsets: ["latin"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: "CAMT Openhouse69",
  description: "ระบบลงทะเบียนและเช็คอิน CAMT Openhouse69",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f15a24",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${sarabun.variable} ${anuphan.variable} ${bai.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
