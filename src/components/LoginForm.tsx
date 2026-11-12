"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const nextParam = useSearchParams().get("next");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await fetch("/api/login", { method: "POST", body: JSON.stringify({ pin }) });
    if (r.ok) {
      const { role } = await r.json();
      const fallback = role === "admin" ? "/admin" : role === "advisor" ? "/queue/desk" : role === "caller" ? "/queue/call" : role === "prize" ? "/prize" : "/scan";
      router.replace(nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : fallback);
      router.refresh();
    }
    else { setErr("รหัสไม่ถูกต้อง"); setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-5">
      <label className="lbl">รหัสเจ้าหน้าที่</label>
      <input
        className="field pin-field !h-14 text-center !text-2xl tracking-[.5em]"
        type="text" inputMode="text" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go"
        name="staff-pin" value={pin} onChange={(e) => setPin(e.target.value.trim())} autoFocus
      />
      {err && <p className="text-sm font-bold text-red-600">{err}</p>}
      <button className="btn w-full" disabled={busy || !pin}>เข้าสู่ระบบ</button>
    </form>
  );
}
