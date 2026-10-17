"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * รีเฟรชข้อมูลหน้าอัตโนมัติ: เมื่อ active (เช่น รอเจ้าหน้าที่สแกนเช็คอิน) จะดึงใหม่ทุก ๆ ช่วงเวลา
 * และดึงใหม่ทุกครั้งที่กลับมาเปิดหน้านี้ (สลับแอป/ปลดล็อกจอ)
 */
export default function LiveRefresh({ active, every = 4000 }: { active: boolean; every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    const t = active ? setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, every) : undefined;
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      if (t) clearInterval(t);
    };
  }, [active, every, router]);
  return null;
}
