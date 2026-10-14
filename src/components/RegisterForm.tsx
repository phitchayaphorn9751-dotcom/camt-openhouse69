"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import SchoolAutocomplete from "./SchoolAutocomplete";

const GRADES: Record<string, string[]> = {
  "ประถมศึกษา": ["ป.1", "ป.2", "ป.3", "ป.4", "ป.5", "ป.6"],
  "มัธยมศึกษาตอนต้น": ["ม.1", "ม.2", "ม.3"],
  "มัธยมศึกษาตอนปลาย": ["ม.4", "ม.5", "ม.6"],
  "ปวช.": ["ปวช.1", "ปวช.2", "ปวช.3"],
  "ปวส./อนุปริญญา": ["ปีที่ 1", "ปีที่ 2"],
  "ปริญญาตรี": ["ปีที่ 1", "ปีที่ 2", "ปีที่ 3", "ปีที่ 4", "ปีที่ 5+"],
  "อื่นๆ": [],
};

export default function RegisterForm({ email }: { email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [level, setLevel] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr("");
    const r = await fetch("/api/register", {
      method: "POST",
      body: JSON.stringify({
        name: f.get("name"), phone: f.get("phone"), school: f.get("school") || "", level: f.get("level") || "", grade: f.get("grade") || "",
        consent: f.get("consent") === "on", website: f.get("website") || "",
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error || "เกิดข้อผิดพลาด"); setBusy(false); return; }
    router.replace("/my");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-5">
      <div>
        <label className="lbl">อีเมล / EMAIL (จากบัญชี Google)</label>
        <input className="field text-muted" value={email} readOnly disabled />
      </div>
      <div>
        <label className="lbl">ชื่อ-นามสกุล / FULL NAME *</label>
        <input name="name" className="field" required minLength={2} autoComplete="name" />
      </div>
      <div>
        <label className="lbl">เบอร์โทรศัพท์ / PHONE *</label>
        <input name="phone" className="field" required inputMode="tel" autoComplete="tel" placeholder="08x-xxx-xxxx" />
      </div>
      <SchoolAutocomplete name="school" />
      <div>
        <label className="lbl">ระดับชั้น / GRADE *</label>
        <div className="grid grid-cols-2 gap-3">
          <select name="level" className="field" required value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="" disabled>ระดับการศึกษา</option>
            {Object.keys(GRADES).map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <select name="grade" className="field" required={(GRADES[level] ?? []).length > 0} disabled={(GRADES[level] ?? []).length === 0} defaultValue="" key={level}>
            <option value="" disabled>ชั้น / ปี</option>
            {(GRADES[level] ?? []).map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="flex items-start gap-3 text-sm text-muted">
        <input name="consent" type="checkbox" required className="mt-1 h-5 w-5 accent-[#f15a24]" />
        ยินยอมให้เก็บและใช้ข้อมูลส่วนบุคคลเพื่อการลงทะเบียนและเช็คอินเข้าร่วมงานนี้เท่านั้น
      </label>
      {err && <p className="text-sm font-bold text-red-600">{err}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? "กำลังบันทึก..." : "ลงทะเบียนและรับ QR"}</button>
    </form>
  );
}
