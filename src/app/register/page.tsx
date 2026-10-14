"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Shell from "@/components/Shell";

function RegisterForm() {
  const router = useRouter();
  const prefillEmail = useSearchParams().get("email") ?? "";
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  // เคยลงทะเบียนในเครื่องนี้แล้ว → ไปที่บัตรเดิม
  useEffect(() => {
    try {
      const c = localStorage.getItem("oh69_code");
      if (c) router.replace(`/ticket/${c}`);
    } catch {}
  }, [router]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr("");
    const r = await fetch("/api/register", {
      method: "POST",
      body: JSON.stringify({
        name: f.get("name"), phone: f.get("phone"), email: f.get("email") || "",
        school: f.get("school") || "", consent: f.get("consent") === "on", website: f.get("website") || "",
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error || "เกิดข้อผิดพลาด"); setBusy(false); return; }
    try { localStorage.setItem("oh69_code", j.code); } catch {}
    router.push(`/ticket/${j.code}`);
  }

  return (
    <>
      <form onSubmit={submit} className="card space-y-4 p-5">
        <div>
          <label className="mb-1 block text-sm font-bold">ชื่อ-นามสกุล *</label>
          <input name="name" className="field" required minLength={2} autoComplete="name" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-bold">เบอร์โทรศัพท์ *</label>
          <input name="phone" className="field" required inputMode="tel" autoComplete="tel" placeholder="08x-xxx-xxxx" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-bold">อีเมล (ไม่บังคับ)</label>
          <input name="email" type="email" className="field" autoComplete="email" defaultValue={prefillEmail} placeholder="รับสำเนา QR ทางอีเมล" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-bold">โรงเรียน / ระดับชั้น</label>
          <input name="school" className="field" />
        </div>
        <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <label className="flex items-start gap-3 text-sm text-muted">
          <input name="consent" type="checkbox" required className="mt-1 h-5 w-5 accent-[#f15a24]" />
          ยินยอมให้เก็บและใช้ข้อมูลส่วนบุคคลเพื่อการลงทะเบียนและเช็คอินเข้าร่วมงานนี้เท่านั้น
        </label>
        {err && <p className="text-sm font-bold text-red-600">{err}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "กำลังบันทึก..." : "ลงทะเบียนและรับ QR"}</button>
      </form>
    </>
  );
}

export default function RegisterPage() {
  return (
    <Shell title="ลงทะเบียนหน้างาน" subtitle="กรอกข้อมูลเพื่อรับ QR Code แล้วแสดงให้เจ้าหน้าที่สแกน">
      <Suspense><RegisterForm /></Suspense>
    </Shell>
  );
}
