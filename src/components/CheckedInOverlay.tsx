"use client";
import { useLang } from "@/components/LangProvider";

/** ป้าย "เช็คอินแล้ว" ทับบน QR: กรอบเขียว + พื้นขาวอมเขียวโปร่ง + เครื่องหมายถูก (สีกำหนดตายตัว อ่านออกทั้งโหมดมืดและสว่าง) */
export default function CheckedInOverlay() {
  const { t } = useLang();
  return (
    <div
      className="absolute inset-0 grid place-items-center rounded-2xl text-center"
      style={{ border: "5px solid #22c55e", background: "rgba(240, 253, 244, .9)", boxShadow: "0 0 18px rgba(34,197,94,.45)" }}
      role="status" aria-label={t("เช็คอินแล้ว")}
    >
      <div>
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full text-[1.75rem] font-black text-white shadow-lg" style={{ background: "#22c55e" }}>✓</span>
        <p className="mt-2 text-[1.125rem] font-extrabold" style={{ color: "#047857" }}>{t("เช็คอินแล้ว")}</p>
      </div>
    </div>
  );
}
