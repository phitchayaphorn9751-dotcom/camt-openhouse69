"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Shell from "@/components/Shell";

function Form() {
  const router = useRouter();
  const next = useSearchParams().get("next") || "/scan";
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await fetch("/api/login", { method: "POST", body: JSON.stringify({ pin }) });
    if (r.ok) { router.replace(next.startsWith("/") ? next : "/scan"); router.refresh(); }
    else { setErr("PIN ไม่ถูกต้อง"); setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-5">
      <label className="block text-sm font-bold">PIN เจ้าหน้าที่</label>
      <input className="field text-center text-2xl tracking-[.5em]" type="password" inputMode="numeric"
        autoComplete="off" value={pin} onChange={(e) => setPin(e.target.value)} autoFocus />
      {err && <p className="text-sm font-bold text-red-600">{err}</p>}
      <button className="btn w-full" disabled={busy || !pin}>เข้าสู่ระบบ</button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <Shell title="เข้าสู่ระบบ" subtitle="สำหรับเจ้าหน้าที่และผู้ดูแล">
      <Suspense><Form /></Suspense>
    </Shell>
  );
}
