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
    <button onClick={toggle} disabled={busy} className={`btn w-full ${open ? "" : "btn-ghost"}`}>
      {open ? "● เปิดรับ Walk-in อยู่ (แตะเพื่อปิด)" : "○ ปิดรับ Walk-in (แตะเพื่อเปิด)"}
    </button>
  );
}
