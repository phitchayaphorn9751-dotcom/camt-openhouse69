"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import SchoolAutocomplete from "./SchoolAutocomplete";
import { SLOT_OPTIONS, slotDisplay } from "@/lib/slot";
import { notify } from "@/lib/toast";

const GradeS: Record<string, string[]> = {
  "ประถมศึกษา": ["ป.1", "ป.2", "ป.3", "ป.4", "ป.5", "ป.6"],
  "มัธยมศึกษาตอนต้น": ["ม.1", "ม.2", "ม.3"],
  "มัธยมศึกษาตอนปลาย": ["ม.4", "ม.5", "ม.6"],
  "ปวช.": ["ปวช.1", "ปวช.2", "ปวช.3"],
  "ปวส./อนุปริญญา": ["ปีที่ 1", "ปีที่ 2"],
  "ปริญญาตรี": ["ปีที่ 1", "ปีที่ 2", "ปีที่ 3", "ปีที่ 4", "ปีที่ 5+"],
  "อื่นๆ": [],
};

export default function RegisterForm({ email, provinces }: { email: string; provinces: string[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [level, setLevel] = useState("");
  const [province, setProvince] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr("");
    const r = await fetch("/api/register", {
      method: "POST",
      body: JSON.stringify({
        name: f.get("name"), phone: f.get("phone"), province, slot: f.get("slot") || "", school: f.get("school") || "", level: f.get("level") || "", grade: f.get("grade") || "",
        consent: f.get("consent") === "on", website: f.get("website") || "",
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error || "เกิดข้อผิดพลาด"); notify("error", "ลงทะเบียนไม่สำเร็จ", j.error || "เกิดข้อผิดพลาด"); setBusy(false); return; }
    notify("success", "ลงทะเบียนสำเร็จ", "บันทึกข้อมูลของคุณแล้ว");
    router.replace("/my");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-5">
      <div>
        <label className="lbl">อีเมล / Email (จากบัญชี Google)</label>
        <input className="field" value={email} readOnly tabIndex={-1} />
      </div>
      <div>
        <label className="lbl">ชื่อ-นามสกุล / Full Name *</label>
        <input name="name" className="field" required minLength={2} autoComplete="name" />
      </div>
      <div>
        <label className="lbl">เบอร์โทรศัพท์ / Phone *</label>
        <input name="phone" className="field" required inputMode="tel" autoComplete="tel" placeholder="08x-xxx-xxxx" />
      </div>
      <div>
        <label className="lbl">จังหวัดของโรงเรียน / Province *</label>
        <select className="field" required value={province} onChange={(e) => setProvince(e.target.value)}>
          <option value="" disabled>เลือกจังหวัด</option>
          {provinces.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <SchoolAutocomplete name="school" province={province} />
      <div>
        <label className="lbl">ระดับชั้น / Grade *</label>
        <div className="grid grid-cols-2 gap-3">
          <select name="level" className="field" required value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="" disabled>เลือกระดับ</option>
            {Object.keys(GradeS).map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <select name="grade" className="field" required={(GradeS[level] ?? []).length > 0} disabled={(GradeS[level] ?? []).length === 0} defaultValue="" key={level}>
            <option value="" disabled>เลือกชั้น/ปี</option>
            {(GradeS[level] ?? []).map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="lbl">รอบเวลาเยี่ยมชม / Visit Round *</label>
        <select name="slot" className="field" required defaultValue="">
          <option value="" disabled>เลือกรอบเวลา</option>
          {SLOT_OPTIONS.map((o) => <option key={o} value={o}>{slotDisplay(o)}</option>)}
        </select>
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="flex items-start gap-3 text-[13px] leading-relaxed text-[#475569]">
        <input name="consent" type="checkbox" required className="mt-1 h-5 w-5 accent-[#f15a24]" />
        ยินยอมให้เก็บและใช้ข้อมูลส่วนบุคคลเพื่อการลงทะเบียนและเช็คอินเข้าร่วมงานนี้เท่านั้น
      </label>
      {err && <p className="text-[13px] font-medium text-red-600">{err}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? "กำลังบันทึก..." : "ลงทะเบียนและรับ QR"}</button>
    </form>
  );
}
