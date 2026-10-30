"use client";
import { useState } from "react";
import SchoolAutocomplete from "@/components/SchoolAutocomplete";
import { GRADES } from "@/lib/grades";
import { SLOT_OPTIONS, slotDisplay } from "@/lib/slot";
import { notify } from "@/lib/toast";

export type EditorData = {
  id?: string; name: string; email: string; phone: string; school: string; province: string; level: string; grade: string; slot: string;
};
export const EMPTY_EDITOR: EditorData = { name: "", email: "", phone: "", school: "", province: "", level: "", grade: "", slot: "" };

/** ฟอร์มแก้ไข/เพิ่มผู้เข้าร่วม (แอดมิน) เปิดเป็นหน้าต่างกลางจอ */
export default function ParticipantEditor({ initial, provinces, onClose, onSaved }: { initial: EditorData; provinces: string[]; onClose: () => void; onSaved: () => void }) {
  const editing = !!initial.id;
  const [d, setD] = useState<EditorData>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: keyof EditorData) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setD((cur) => ({ ...cur, [k]: e.target.value }));

  const levels = Object.keys(GRADES);
  const grades = GRADES[d.level] ?? [];
  const slotOptions = d.slot && !SLOT_OPTIONS.includes(d.slot) ? [d.slot, ...SLOT_OPTIONS] : SLOT_OPTIONS;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const body = { name: d.name, email: d.email, phone: d.phone, school: d.school, province: d.province, level: d.level, grade: d.grade, slot: d.slot };
    const r = await fetch(editing ? `/api/participants/${initial.id}` : "/api/participants", { method: editing ? "PATCH" : "POST", body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error || "บันทึกไม่สำเร็จ"); notify("error", "บันทึกไม่สำเร็จ", j.error || "กรุณาลองใหม่"); return; }
    notify("success", editing ? "บันทึกการแก้ไขแล้ว" : "เพิ่มผู้เข้าร่วมแล้ว", d.name);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-900/55 p-3 backdrop-blur-sm" onClick={onClose}>
      <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-surface shadow-2xl">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-[1.0625rem] font-extrabold text-brand md:text-lg">{editing ? "แก้ไขข้อมูลผู้เข้าร่วม" : "เพิ่มผู้เข้าร่วม"}</h2>
        </div>
        <div className="space-y-3 overflow-y-auto px-5 py-4">
          <div>
            <label className="lbl">ชื่อ-นามสกุล *</label>
            <input className="field" value={d.name} onChange={set("name")} required minLength={2} autoFocus />
          </div>
          <div>
            <label className="lbl">{editing ? "อีเมล (Gmail) — แก้ไขไม่ได้" : "อีเมล"}</label>
            <input
              className="field" type="email" value={d.email} onChange={set("email")} autoCapitalize="none" placeholder="name@gmail.com"
              readOnly={editing} tabIndex={editing ? -1 : 0}
              style={editing ? { background: "#eef1f6", color: "#64708a", cursor: "not-allowed" } : undefined}
            />
            {editing && <p className="mt-1 text-[0.8125rem] text-muted">ใช้จับคู่กับบัญชี Google ที่ผู้เข้าร่วมล็อกอิน จึงแก้ไขไม่ได้</p>}
          </div>
          <div>
            <label className="lbl">เบอร์โทรศัพท์</label>
            <input className="field" value={d.phone} onChange={set("phone")} inputMode="tel" placeholder="08x-xxx-xxxx" />
          </div>
          <div>
            <label className="lbl">จังหวัดของโรงเรียน</label>
            <select className="field" value={d.province} onChange={set("province")}>
              <option value="">ไม่ระบุ</option>
              {d.province && !provinces.includes(d.province) && <option value={d.province}>{d.province}</option>}
              {provinces.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <SchoolAutocomplete name="school" province={d.province} initial={initial.school} required={false} onChange={(v) => setD((cur) => ({ ...cur, school: v }))} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="lbl">ระดับชั้น</label>
              <select className="field" value={d.level} onChange={(e) => setD((cur) => ({ ...cur, level: e.target.value, grade: "" }))}>
                <option value="">ไม่ระบุ</option>
                {d.level && !levels.includes(d.level) && <option value={d.level}>{d.level}</option>}
                {levels.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="lbl">ชั้น/ปี</label>
              <select className="field" value={d.grade} onChange={set("grade")} disabled={grades.length === 0 && !d.grade}>
                <option value="">ไม่ระบุ</option>
                {d.grade && !grades.includes(d.grade) && <option value={d.grade}>{d.grade}</option>}
                {grades.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="lbl">รอบเวลาเยี่ยมชม</label>
            <select className="field" value={d.slot} onChange={set("slot")}>
              <option value="">ไม่ระบุ</option>
              {slotOptions.map((o) => <option key={o} value={o}>{slotDisplay(o)}</option>)}
            </select>
          </div>
          {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-[0.8125rem] font-semibold text-red-600">{err}</p>}
        </div>
        <div className="flex gap-2 border-t border-line bg-surface-2 px-5 py-3">
          <button type="button" onClick={onClose} className="btn btn-ghost flex-1">ยกเลิก</button>
          <button className="btn flex-1" disabled={busy}>{busy ? "กำลังบันทึก..." : "บันทึก"}</button>
        </div>
      </form>
    </div>
  );
}
