"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** รีเฟรชข้อมูลหน้าอัตโนมัติ (เช่น รอเจ้าหน้าที่สแกนเช็คอิน) เมื่อเปิดหน้าอยู่ */
export default function LiveRefresh({ active, every = 6000 }: { active: boolean; every?: number }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, every);
    return () => clearInterval(t);
  }, [active, every, router]);
  return null;
}
