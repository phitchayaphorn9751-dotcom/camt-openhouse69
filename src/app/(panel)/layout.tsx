import { redirect } from "next/navigation";
import { AdminFrame } from "@/components/admin/AdminShell";
import { getRole } from "@/lib/auth";

/** กลุ่มหน้าสตาฟ/แอดมิน: โครงเมนูอยู่ที่ layout นี้ จึงค้างอยู่ตอนสลับหน้า (ไม่ต้องโหลดใหม่) */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const role = await getRole();
  if (!role) redirect("/login");
  return <AdminFrame role={role}>{children}</AdminFrame>;
}
