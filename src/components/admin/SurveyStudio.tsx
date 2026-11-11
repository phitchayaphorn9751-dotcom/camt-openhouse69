"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import SurveyForm from "@/components/SurveyForm";
import { QUESTION_TYPES, TYPE_LABEL, type Question, type QuestionType, type Survey } from "@/lib/survey";
import { Mark, TypeHint } from "@/components/Mark";
import Icon from "./Icon";
import { confirmDialog, notify } from "@/lib/toast";

const newId = () => `q_${Math.random().toString(36).slice(2, 8)}`;
const needsOptions = (t: QuestionType) => t === "single" || t === "multi";
const blank = (type: QuestionType): Question => ({
  id: newId(), type, label: "", required: false,
  ...(needsOptions(type) ? { options: ["ตัวเลือกที่ 1"] } : {}),
});

type Active = "title" | string | null;

/** ช่องข้อความที่ขยายความสูงตามเนื้อหา (ชื่อ/คำอธิบายยาวแล้วตัดบรรทัดเอง) */
function AutoTextarea({ value, onChange, className, placeholder, maxLength }: {
  value: string; onChange: (v: string) => void; className?: string; placeholder?: string; maxLength?: number;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref} rows={1} value={value} maxLength={maxLength} placeholder={placeholder}
      style={{ display: "block", width: "100%", resize: "none", overflow: "hidden" }}
      className={className}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
    />
  );
}

/** ตัวสร้างแบบประเมินหน้าตาแบบ Google Form: การ์ดหัวเรื่อง + การ์ดคำถามที่กดแล้วขยายเป็นโหมดแก้ไข */
export default function SurveyStudio({ initial, results, responses }: { initial: Survey; results: React.ReactNode; responses: number }) {
  const router = useRouter();
  const [s, setS] = useState<Survey>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [tab, setTab] = useState<"q" | "r">("q");
  const [active, setActive] = useState<Active>("title");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [preview, setPreview] = useState(false);
  const focusId = useRef<string | null>(null);

  const dirty = useMemo(() => JSON.stringify(s) !== saved, [s, saved]);
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const patch = (id: string, p: Partial<Question>) =>
    setS((cur) => ({ ...cur, questions: cur.questions.map((q) => (q.id === id ? { ...q, ...p } : q)) }));

  function addAfter(id: Active, type: QuestionType = "single") {
    const q = blank(type);
    setS((cur) => {
      const i = id && id !== "title" ? cur.questions.findIndex((x) => x.id === id) : -1;
      const qs = [...cur.questions];
      qs.splice(i < 0 ? qs.length : i + 1, 0, q);
      return { ...cur, questions: qs };
    });
    setActive(q.id);
    focusId.current = q.id;
  }

  function duplicate(id: string) {
    const src = s.questions.find((q) => q.id === id);
    if (!src) return;
    const copy: Question = { ...src, id: newId(), options: src.options ? [...src.options] : undefined };
    setS((cur) => {
      const i = cur.questions.findIndex((x) => x.id === id);
      const qs = [...cur.questions];
      qs.splice(i + 1, 0, copy);
      return { ...cur, questions: qs };
    });
    setActive(copy.id);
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

  async function remove(id: string) {
    if (!(await confirmDialog("ลบคำถามข้อนี้?", "คำถามและตัวเลือกของข้อนี้จะหายไป", { okLabel: "ลบ", danger: true }))) return;
    setS((cur) => ({ ...cur, questions: cur.questions.filter((q) => q.id !== id) }));
    setActive(null);
    notify("info", "ลบคำถามแล้ว", "กด “บันทึก” เพื่อยืนยันการเปลี่ยนแปลง");
  }

  /** ตัดตัวเลือกว่าง/ซ้ำก่อนบันทึก และตรวจความถูกต้องพร้อมบอกข้อที่มีปัญหา */
  function clean(): { ok: true; survey: Survey } | { ok: false; id: string; text: string } {
    const questions: Question[] = [];
    for (let i = 0; i < s.questions.length; i++) {
      const q = s.questions[i];
      if (!q.label.trim()) return { ok: false, id: q.id, text: `ข้อ ${i + 1}: ยังไม่ได้พิมพ์คำถาม` };
      if (needsOptions(q.type)) {
        const opts = [...new Set((q.options ?? []).map((o) => o.trim()).filter(Boolean))];
        if (opts.length < 2) return { ok: false, id: q.id, text: `ข้อ ${i + 1}: ต้องมีตัวเลือกอย่างน้อย 2 ข้อ` };
        questions.push({ ...q, label: q.label.trim(), options: opts });
      } else questions.push({ ...q, label: q.label.trim(), options: undefined });
    }
    if (s.enabled && questions.length === 0) return { ok: false, id: "title", text: "ต้องมีคำถามอย่างน้อย 1 ข้อก่อนเปิดใช้งาน" };
    return { ok: true, survey: { ...s, title: s.title.trim() || "แบบประเมินความพึงพอใจ", questions } };
  }

  async function save() {
    const c = clean();
    if (!c.ok) { setMsg({ ok: false, text: c.text }); notify("error", "บันทึกไม่สำเร็จ", c.text); setActive(c.id); setTab("q"); return; }
    setSaving(true); setMsg(null);
    const r = await fetch("/api/admin/survey", { method: "PUT", body: JSON.stringify(c.survey) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { router.refresh(); setS(c.survey); setSaved(JSON.stringify(c.survey)); setMsg({ ok: true, text: "บันทึกแล้ว" }); notify("success", "บันทึกแบบประเมินแล้ว", c.survey.enabled ? "เปิดใช้งานแบบประเมิน" : "ปิดการใช้งานแบบประเมิน"); }
    else { setMsg({ ok: false, text: j.error || "บันทึกไม่สำเร็จ" }); notify("error", "บันทึกไม่สำเร็จ", j.error || "กรุณาลองใหม่"); }
    setSaving(false);
  }

  // โฟกัสช่องคำถามของการ์ดที่เพิ่งเพิ่ม
  const setLabelRef = (id: string) => (el: HTMLInputElement | null) => {
    if (el && focusId.current === id) { el.focus(); focusId.current = null; }
  };

  const optionRow = (q: Question, oi: number) => {
    const opts = q.options ?? [];
    const setOpts = (next: string[]) => patch(q.id, { options: next });
    return (
      <div key={oi} className="group flex items-center gap-3">
        <Mark kind={q.type === "multi" ? "multi" : "single"} />
        <input
          className="gf-input" value={opts[oi]} placeholder={`ตัวเลือกที่ ${oi + 1}`} autoFocus={oi === opts.length - 1 && opts[oi] === "" && oi > 0}
          onChange={(e) => setOpts(opts.map((o, k) => (k === oi ? e.target.value : o)))}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); const n = [...opts]; n.splice(oi + 1, 0, ""); setOpts(n); }
            else if (e.key === "Backspace" && opts[oi] === "" && opts.length > 1) { e.preventDefault(); setOpts(opts.filter((_, k) => k !== oi)); }
          }}
        />
        <button
          onClick={() => setOpts(opts.filter((_, k) => k !== oi))} disabled={opts.length <= 1} aria-label="ลบตัวเลือก"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted enabled:hover:bg-page disabled:opacity-30"
        >
          <Icon name="close" size={16} />
        </button>
      </div>
    );
  };

  const toolbar = (id: Active) => (
    <div className="flex flex-row gap-1 rounded-xl border border-line bg-surface p-1.5 shadow-md lg:flex-col">
      <button onClick={() => addAfter(id)} aria-label="เพิ่มคำถาม" title="เพิ่มคำถาม" className="grid h-10 w-10 place-items-center rounded-lg text-brand hover:bg-orange-50"><Icon name="plus" size={22} /></button>
      <button onClick={() => setPreview(true)} aria-label="ดูตัวอย่าง" title="ดูตัวอย่าง" className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:bg-page"><Icon name="eye" size={20} /></button>
    </div>
  );

  const cardBase = "relative rounded-[10px] bg-surface shadow-[0_1px_3px_rgba(30,42,68,.12),0_1px_2px_rgba(30,42,68,.08)] cursor-default";

  return (
    <div className="rounded-2xl bg-brand-soft p-3 pb-24 md:p-6 lg:pb-6">
      {/* แถบควบคุม */}
      <div className="sticky top-0 z-30 -mx-3 -mt-3 mb-4 flex flex-wrap items-center gap-3 rounded-t-2xl border-b border-orange-100 bg-white px-4 py-2.5 shadow-sm md:-mx-6 md:-mt-6 md:px-6">
        <div className="flex gap-1">
          {([["q", "คำถาม"], ["r", `คำตอบ (${responses})`]] as const).map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`relative px-4 py-2.5 text-[0.9375rem] font-bold ${tab === k ? "text-brand after:absolute after:inset-x-3 after:-bottom-[11px] after:h-[3px] after:rounded-full after:bg-brand" : "text-muted hover:text-ink"}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2.5 sm:ml-auto sm:w-auto sm:gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-[0.875rem] font-semibold">
            <span className={s.enabled ? "text-emerald-600" : "text-muted"}>{s.enabled ? "เปิดใช้งาน" : "ปิดอยู่"}</span>
            <button
              onClick={() => setS({ ...s, enabled: !s.enabled })} role="switch" aria-checked={s.enabled} aria-label="เปิด/ปิดแบบประเมิน"
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${s.enabled ? "bg-brand" : "bg-slate-300"}`}
            >
              <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${s.enabled ? "left-[22px]" : "left-0.5"}`} />
            </button>
          </label>
          <button onClick={() => setPreview(true)} className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-line bg-surface px-3.5 text-[0.875rem] font-semibold hover:bg-page">
            <Icon name="eye" size={18} /> ตัวอย่าง
          </button>
          <button onClick={save} disabled={saving || !dirty} className="btn !min-h-10 flex-1 px-5 text-[0.875rem] sm:flex-none">{saving ? "กำลังบันทึก..." : "บันทึก"}</button>
        </div>
        {(msg || dirty) && (
          <p className={`w-full text-[0.8125rem] font-semibold ${msg && !msg.ok ? "text-red-600" : dirty ? "text-amber-600" : "text-emerald-600"}`}>
            {msg && !msg.ok ? msg.text : dirty ? "มีการเปลี่ยนแปลงที่ยังไม่ได้บันทึก" : msg?.text}
          </p>
        )}
      </div>

      {tab === "r" ? (
        <div className="mx-auto max-w-3xl">{results}</div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-3">
          {/* การ์ดหัวเรื่อง */}
          <div className="relative" onClick={() => setActive("title")}>
            <section className={`${cardBase} border-t-[10px] border-t-brand p-5 md:p-6 ${active === "title" ? "ring-1 ring-orange-200" : ""}`}>
              <AutoTextarea className="gf-input gf-title" value={s.title} maxLength={120} placeholder="ชื่อแบบประเมิน" onChange={(v) => setS({ ...s, title: v })} />
              <div className="mt-2">
                <AutoTextarea className="gf-input" value={s.description} maxLength={500} placeholder="คำอธิบายแบบประเมิน (แสดงด้านบนของแบบประเมิน)" onChange={(v) => setS({ ...s, description: v })} />
              </div>
              <p className="mt-3 text-[0.8125rem] text-muted">
                {s.enabled ? "เปิดอยู่: ผู้ที่เช็คอินแล้วต้องทำแบบประเมินก่อนจึงจะได้ตั๋วแลกของรางวัล" : "ปิดอยู่: ผู้ที่เช็คอินแล้วจะได้ตั๋วแลกของรางวัลทันที โดยไม่ต้องทำแบบประเมิน"}
              </p>
            </section>
            {active === "title" && <div className="absolute left-full top-0 ml-3 hidden lg:block">{toolbar("title")}</div>}
          </div>

          {/* การ์ดคำถาม */}
          {s.questions.map((q, i) => {
            const on = active === q.id;
            return (
              <div key={q.id} className="relative" onClick={() => !on && setActive(q.id)}>
                <section className={`${cardBase} border-l-[6px] p-5 md:p-6 ${on ? "border-l-brand" : "border-l-transparent hover:shadow-md"} ${on ? "" : "cursor-pointer"}`}>
                  {on ? (
                    <>
                      <div className="flex flex-col gap-3 md:flex-row md:items-start">
                        <div className="min-w-0 flex-1"><input ref={setLabelRef(q.id)} className="gf-q" value={q.label} maxLength={300} placeholder="คำถาม" onChange={(e) => patch(q.id, { label: e.target.value })} /></div>
                        <div className="md:w-72 md:shrink-0"><select
                          className="field" value={q.type} aria-label="ชนิดคำถาม"
                          onChange={(e) => {
                            const type = e.target.value as QuestionType;
                            patch(q.id, { type, options: needsOptions(type) ? (q.options?.length ? q.options : ["ตัวเลือกที่ 1"]) : undefined });
                          }}
                        >
                          {QUESTION_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
                        </select></div>
                      </div>

                      <input
                        className="field mt-4 !h-10 !text-[0.875rem]" value={q.section ?? ""} maxLength={80}
                        placeholder="หัวข้อส่วน (ไม่บังคับ) เช่น บูธ 5 สาขา — ข้อที่ต่อกันและหัวข้อเดียวกันจะรวมเป็นกลุ่ม"
                        onChange={(e) => patch(q.id, { section: e.target.value })} aria-label="หัวข้อส่วน"
                      />
                      {q.type === "rating" && (
                        <input
                          className="field mt-2 !h-10 !text-[0.875rem]" value={q.group ?? ""} maxLength={80}
                          placeholder="หัวข้อย่อย (ไม่บังคับ) เช่น กลุ่ม Experience Studio"
                          onChange={(e) => patch(q.id, { group: e.target.value })} aria-label="หัวข้อย่อย"
                        />
                      )}
                      {needsOptions(q.type) && <p className="mt-2 text-[0.75rem] text-muted">เคล็ดลับ: ตัวเลือกที่ขึ้นต้นด้วย “## ” จะเป็นหัวข้อคั่นกลุ่ม (เลือกไม่ได้)</p>}
                      <div className="mt-5 space-y-1.5">
                        {needsOptions(q.type) && (
                          <>
                            {(q.options ?? []).map((_, oi) => optionRow(q, oi))}
                            <div className="flex items-center gap-3">
                              <Mark kind={q.type === "multi" ? "multi" : "single"} dashed />
                              <button onClick={() => patch(q.id, { options: [...(q.options ?? []), ""] })} className="py-2 text-[0.875rem] font-semibold text-brand hover:underline">เพิ่มตัวเลือก</button>
                            </div>
                          </>
                        )}
                        {q.type === "rating" && <div className="flex gap-1 text-3xl text-slate-300" aria-hidden>{"★★★★★"}</div>}
                        {q.type === "text" && <div className="w-2/3 border-b border-dashed border-slate-300 pb-2 text-[0.875rem] text-muted">ข้อความคำตอบของผู้ตอบ</div>}
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-end gap-1 border-t border-line pt-3">
                        <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="เลื่อนขึ้น" title="เลื่อนขึ้น" className="grid h-10 w-10 place-items-center rounded-full text-muted enabled:hover:bg-page disabled:opacity-30"><Icon name="arrowUp" size={18} /></button>
                        <button onClick={() => move(i, 1)} disabled={i === s.questions.length - 1} aria-label="เลื่อนลง" title="เลื่อนลง" className="grid h-10 w-10 place-items-center rounded-full text-muted enabled:hover:bg-page disabled:opacity-30"><Icon name="arrowDown" size={18} /></button>
                        <button onClick={() => duplicate(q.id)} aria-label="ทำสำเนา" title="ทำสำเนา" className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-page"><Icon name="copy" size={18} /></button>
                        <button onClick={() => remove(q.id)} aria-label="ลบ" title="ลบ" className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-red-50 hover:text-red-600"><Icon name="trash" size={18} /></button>
                        <div className="lg:hidden">
                          <button onClick={() => addAfter(q.id)} aria-label="เพิ่มคำถามต่อจากข้อนี้" title="เพิ่มคำถาม" className="grid h-10 w-10 place-items-center rounded-full text-brand hover:bg-orange-50"><Icon name="plus" size={20} /></button>
                        </div>
                        <span className="mx-2 hidden h-7 w-px bg-line sm:block" />
                        <label className="flex cursor-pointer items-center gap-2.5 pl-2 text-[0.875rem]">
                          จำเป็น
                          <button
                            onClick={() => patch(q.id, { required: !q.required })} role="switch" aria-checked={q.required} aria-label="จำเป็นต้องตอบ"
                            className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${q.required ? "bg-brand" : "bg-slate-300"}`}
                          >
                            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${q.required ? "left-[18px]" : "left-0.5"}`} />
                          </button>
                        </label>
                      </div>
                    </>
                  ) : (
                    <div className="pointer-events-none">
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                        <p className="min-w-0 font-semibold leading-snug">{i + 1}. {q.label || <span className="text-muted">คำถามที่ยังไม่มีชื่อ</span>}{q.required && <span className="text-red-500"> *</span>}</p>
                        <TypeHint type={q.type} />
                      </div>
                      <div className="mt-3 space-y-2 text-[0.875rem]">
                        {needsOptions(q.type) && (q.options ?? []).filter(Boolean).filter((o) => !o.startsWith("## ")).map((o, k) => (
                          <div key={k} className="flex items-center gap-3">
                            <Mark kind={q.type === "multi" ? "multi" : "single"} />{o}
                          </div>
                        ))}
                        {q.type === "rating" && <div className="flex gap-1 text-2xl text-slate-300">{"★★★★★"}</div>}
                        {q.type === "text" && <div className="w-2/3 border-b border-dashed border-slate-300 pb-1.5 text-muted">ข้อความคำตอบของผู้ตอบ</div>}
                      </div>
                    </div>
                  )}
                </section>
                {on && <div className="absolute left-full top-0 ml-3 hidden lg:block">{toolbar(q.id)}</div>}
              </div>
            );
          })}

          {s.questions.length === 0 && (
            <p className="rounded-[10px] bg-white/70 py-8 text-center text-[0.875rem] text-muted">ยังไม่มีคำถาม กดปุ่มด้านล่างเพื่อเพิ่มคำถามข้อแรก</p>
          )}
          <button onClick={() => addAfter(s.questions.at(-1)?.id ?? null)} className="flex w-full items-center justify-center gap-2 rounded-[10px] border-2 border-dashed border-orange-200 bg-white/60 py-3.5 text-[0.9375rem] font-bold text-brand hover:bg-surface">
            <Icon name="plus" size={18} /> เพิ่มคำถาม
          </button>
        </div>
      )}

      {/* ตัวอย่างหน้าที่ผู้ใช้เห็น */}
      {preview && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-page text-ink">
          <div className="border-b border-line bg-surface px-4 py-3">
            <div className="text-chrome text-[1.125rem] font-extrabold">CAMT Nextopia</div>
          </div>
          <div className="mx-auto w-full max-w-md px-4 pb-16 pt-5">
            <h1 className="text-center text-[1.75rem] font-extrabold leading-tight">{s.title || "แบบประเมิน"}</h1>
            {s.description && <p className="mt-1.5 text-center text-[0.875rem] text-muted">{s.description}</p>}
            <div className="mt-4"><SurveyForm survey={s} preview /></div>
          </div>
          <button onClick={() => setPreview(false)} className="fixed right-4 top-3 z-50 inline-flex h-11 items-center gap-2 rounded-xl bg-surface px-4 text-[0.875rem] font-bold text-ink shadow-lg">
            <Icon name="close" size={18} /> ปิดตัวอย่าง
          </button>
        </div>
      )}
    </div>
  );
}
