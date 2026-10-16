"use client";
import { useState } from "react";
import { QUESTION_TYPES, TYPE_LABEL, type Question, type QuestionType, type Survey } from "@/lib/survey";
import Icon from "./Icon";

const newId = () => `q_${Math.random().toString(36).slice(2, 8)}`;

/** ตัวสร้างแบบประเมิน: เพิ่ม/แก้/ลบ/เรียงคำถาม เปิด-ปิดใช้งาน แล้วบันทึก */
export default function SurveyBuilder({ initial }: { initial: Survey }) {
  const [s, setS] = useState<Survey>(initial);
  const [optText, setOptText] = useState<Record<string, string>>(
    Object.fromEntries(initial.questions.map((q) => [q.id, (q.options ?? []).join("\n")])),
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const patch = (id: string, p: Partial<Question>) =>
    setS((cur) => ({ ...cur, questions: cur.questions.map((q) => (q.id === id ? { ...q, ...p } : q)) }));

  function add(type: QuestionType) {
    const q: Question = {
      id: newId(), type, label: "", required: true,
      ...(type === "single" || type === "multi" ? { options: ["ตัวเลือกที่ 1", "ตัวเลือกที่ 2"] } : {}),
    };
    setOptText((o) => ({ ...o, [q.id]: (q.options ?? []).join("\n") }));
    setS((cur) => ({ ...cur, questions: [...cur.questions, q] }));
  }

  function move(i: number, d: -1 | 1) {
    setS((cur) => {
      const qs = [...cur.questions];
      const j = i + d;
      if (j < 0 || j >= qs.length) return cur;
      [qs[i], qs[j]] = [qs[j], qs[i]];
      return { ...cur, questions: qs };
    });
  }

  function remove(id: string) {
    if (!confirm("ลบคำถามข้อนี้?")) return;
    setS((cur) => ({ ...cur, questions: cur.questions.filter((q) => q.id !== id) }));
  }

  async function save() {
    setSaving(true); setMsg(null);
    const r = await fetch("/api/admin/survey", { method: "PUT", body: JSON.stringify(s) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? { ok: true, text: "บันทึกแบบประเมินแล้ว" } : { ok: false, text: j.error || "บันทึกไม่สำเร็จ" });
    setSaving(false);
  }

  return (
    <div className="space-y-4">
      <section className="card p-5 md:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-bold">เปิดใช้งานแบบประเมิน</p>
            <p className="text-[13px] text-muted">
              {s.enabled
                ? "เปิดอยู่: ผู้ที่เช็คอินแล้วต้องทำแบบประเมินก่อนจึงจะได้ตั๋วแลกของรางวัล"
                : "ปิดอยู่: ผู้ที่เช็คอินแล้วจะได้ตั๋วแลกของรางวัลทันที โดยไม่ต้องทำแบบประเมิน"}
            </p>
          </div>
          <button
            onClick={() => setS({ ...s, enabled: !s.enabled })} role="switch" aria-checked={s.enabled} aria-label="เปิด/ปิดแบบประเมิน"
            className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${s.enabled ? "bg-brand" : "bg-[#cbd2de]"}`}
          >
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${s.enabled ? "left-7" : "left-1"}`} />
          </button>
        </div>
        <div className="mt-5 grid gap-4">
          <div>
            <label className="lbl">ชื่อแบบประเมิน</label>
            <input className="field" value={s.title} maxLength={120} onChange={(e) => setS({ ...s, title: e.target.value })} />
          </div>
          <div>
            <label className="lbl">คำอธิบายสั้นๆ (แสดงด้านบนแบบประเมิน)</label>
            <textarea className="field !h-24 py-3" value={s.description} maxLength={500} onChange={(e) => setS({ ...s, description: e.target.value })} />
          </div>
        </div>
      </section>

      {s.questions.map((q, i) => (
        <section key={q.id} className="card p-5 md:p-6">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-[13px] font-bold text-white">{i + 1}</span>
            <select className="field !h-10 max-w-60 !text-[13px]" value={q.type} onChange={(e) => {
              const type = e.target.value as QuestionType;
              const needs = type === "single" || type === "multi";
              patch(q.id, { type, options: needs ? (q.options?.length ? q.options : ["ตัวเลือกที่ 1", "ตัวเลือกที่ 2"]) : undefined });
              if (needs && !optText[q.id]) setOptText((o) => ({ ...o, [q.id]: "ตัวเลือกที่ 1\nตัวเลือกที่ 2" }));
            }}>
              {QUESTION_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
            </select>
            <div className="ml-auto flex gap-1.5">
              <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="เลื่อนขึ้น" className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted enabled:hover:bg-page disabled:opacity-40"><Icon name="arrowUp" size={16} /></button>
              <button onClick={() => move(i, 1)} disabled={i === s.questions.length - 1} aria-label="เลื่อนลง" className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted enabled:hover:bg-page disabled:opacity-40"><Icon name="arrowDown" size={16} /></button>
              <button onClick={() => remove(q.id)} aria-label="ลบคำถาม" className="grid h-9 w-9 place-items-center rounded-lg border border-line text-red-600 hover:bg-red-50"><Icon name="trash" size={16} /></button>
            </div>
          </div>
          <label className="lbl">คำถาม</label>
          <input className="field" value={q.label} maxLength={300} placeholder="พิมพ์คำถาม" onChange={(e) => patch(q.id, { label: e.target.value })} />

          {(q.type === "single" || q.type === "multi") && (
            <div className="mt-4">
              <label className="lbl">ตัวเลือก (1 บรรทัด = 1 ตัวเลือก)</label>
              <textarea
                className="field !h-32 py-3" value={optText[q.id] ?? ""}
                onChange={(e) => {
                  setOptText((o) => ({ ...o, [q.id]: e.target.value }));
                  patch(q.id, { options: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean) });
                }}
              />
            </div>
          )}
          {q.type === "rating" && <p className="mt-3 text-[13px] text-muted">ผู้ตอบให้คะแนน ★ 1–5 ดาว</p>}

          <label className="mt-4 flex items-center gap-3 text-[14px]">
            <input type="checkbox" className="h-5 w-5 accent-[#f15a24]" checked={q.required} onChange={(e) => patch(q.id, { required: e.target.checked })} />
            ต้องตอบข้อนี้ (บังคับ)
          </label>
        </section>
      ))}

      <section className="card p-5 md:p-6">
        <p className="mb-3 font-bold">เพิ่มคำถาม</p>
        <div className="flex flex-wrap gap-2">
          {QUESTION_TYPES.map((t) => (
            <button key={t} onClick={() => add(t)} className="inline-flex items-center gap-1.5 rounded-[10px] border border-line bg-white px-4 py-2.5 text-[14px] font-semibold hover:border-brand hover:text-brand">
              <Icon name="plus" size={16} /> {TYPE_LABEL[t]}
            </button>
          ))}
        </div>
      </section>

      <div className="sticky bottom-20 z-10 flex flex-wrap items-center gap-3 rounded-[14px] border border-line bg-white/95 p-3 shadow-lg backdrop-blur lg:bottom-4">
        <button onClick={save} disabled={saving} className="btn min-w-40">{saving ? "กำลังบันทึก..." : "บันทึกแบบประเมิน"}</button>
        {msg && <span className={`text-[14px] font-semibold ${msg.ok ? "text-emerald-600" : "text-red-600"}`}>{msg.text}</span>}
        <span className="ml-auto hidden text-[12px] text-muted md:block">แก้คำถามหลังมีคนตอบแล้ว อาจทำให้สรุปผลของข้อนั้นคลาดเคลื่อน</span>
      </div>
    </div>
  );
}
