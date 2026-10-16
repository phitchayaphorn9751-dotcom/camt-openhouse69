"use client";
import { useState } from "react";

export default function WalkinToggle({ initial }: { initial: boolean }) {
  const [open, setOpen] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    const r = await fetch("/api/admin/settings", { method: "PUT", body: JSON.stringify({ walkinOpen: !open }) });
    if (r.ok) setOpen(!open);
    setBusy(false);
  }
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="font-bold">รับลงทะเบียนหน้างาน (Walk-in)</p>
        <p className="text-[13px] text-muted">{open ? "เปิดอยู่ ผู้ที่ไม่มีใบสมัครลงทะเบียนเองได้" : "ปิดอยู่ ผู้ที่ไม่มีใบสมัครจะลงทะเบียนไม่ได้"}</p>
      </div>
      <button
        onClick={toggle} disabled={busy} role="switch" aria-checked={open} aria-label="เปิด/ปิดรับ Walk-in"
        className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${open ? "bg-brand" : "bg-[#cbd2de]"} ${busy ? "opacity-60" : ""}`}
      >
        <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${open ? "left-7" : "left-1"}`} />
      </button>
    </div>
  );
}
