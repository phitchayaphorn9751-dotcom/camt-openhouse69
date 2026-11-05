"use client";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";

type School = { name: string; province: string };
const HINT = "กรุณาเลือกโรงเรียนจากรายการ หรือกด “ไม่พบโรงเรียนของฉัน”";

/**
 * ช่องกรอกโรงเรียน: พิมพ์แล้วเลือกจากรายการ (บังคับเลือกจากรายการ)
 * ถ้าไม่พบ กด "ไม่พบโรงเรียนของฉัน" เพื่อพิมพ์ชื่อเองได้
 */
export default function SchoolAutocomplete({ name, province = "", initial = "", onChange, required = true }: { name: string; province?: string; initial?: string; onChange?: (v: string) => void; required?: boolean }) {
  const { t } = useLang();
  const [text, setText] = useState(initial);
  const [picked, setPicked] = useState(!!initial);
  const [manual, setManual] = useState(false);
  const [results, setResults] = useState<School[]>([]);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    const off = (e: Event) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, []);

  // บังคับให้เลือกจากรายการ ยกเว้นโหมดพิมพ์เอง
  useEffect(() => {
    input.current?.setCustomValidity(manual || picked || !required || !text.trim() ? "" : t(HINT));
  }, [manual, picked, text, required, t]);

  function change(next: string) {
    setText(next); setHi(-1); setPicked(false); onChange?.(next);
    if (manual) return;
    if (timer.current) clearTimeout(timer.current);
    const q = next.trim();
    if (!q) { setResults([]); setOpen(false); return; }
    const mine = ++seq.current;
    timer.current = setTimeout(async () => {
      try {
        const r = await fetch(`/api/schools/search?q=${encodeURIComponent(q)}&province=${encodeURIComponent(province)}`);
        const data: School[] = await r.json();
        if (mine !== seq.current) return; // ข้ามผลลัพธ์ของคำค้นเก่า
        setResults(data); setOpen(true);
      } catch { setResults([]); setOpen(false); }
    }, 200);
  }

  function pick(s: School) { setText(s.name); onChange?.(s.name); setPicked(true); setResults([]); setOpen(false); setHi(-1); }

  function toggleManual() {
    setManual((m) => !m); setOpen(false); setResults([]); setPicked(false); setText(""); onChange?.("");
    input.current?.focus();
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => (h + 1) % results.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => (h <= 0 ? results.length - 1 : h - 1)); }
    else if (e.key === "Enter" && hi >= 0) { e.preventDefault(); pick(results[hi]); }
    else if (e.key === "Escape") setOpen(false);
  }

  return (
    <div ref={box} className="relative">
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label className="lbl !mb-0">{required ? t("โรงเรียน / School *") : t("โรงเรียน")}</label>
        <button type="button" onClick={toggleManual} className="text-[0.8125rem] font-semibold text-brand underline">
          {manual ? t("กลับไปค้นหาจากรายการ") : t("ไม่พบโรงเรียนของฉัน")}
        </button>
      </div>
      <input
        ref={input} className="field" type="text" required={required} autoComplete="off" role="combobox"
        aria-controls="school-listbox" aria-expanded={open} aria-autocomplete="list"
        value={text} onChange={(e) => change(e.target.value)} onKeyDown={onKey}
        onFocus={() => text.trim() && !picked && !manual && setOpen(true)}
        placeholder={manual ? t("พิมพ์ชื่อโรงเรียนของคุณ (ไทย/อังกฤษ)") : t("พิมพ์เพื่อค้นหาชื่อโรงเรียน...")}
      />
      <input type="hidden" name={name} value={text} />
      {open && (
        <ul id="school-listbox" role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-line bg-surface shadow-xl">
          {results.map((s, i) => (
            <li
              key={`${s.name}-${s.province}`} role="option" aria-selected={i === hi}
              onPointerDown={(e) => { e.preventDefault(); pick(s); }} onMouseEnter={() => setHi(i)}
              className={`cursor-pointer border-b border-line px-4 py-3 text-[0.875rem] ${i === hi ? "bg-orange-50" : ""}`}
            >
              {s.name}
              {s.province && <span className="ml-1.5 text-muted">({s.province})</span>}
            </li>
          ))}
          {text.trim() && (
            <li
              role="option" aria-selected={false}
              onPointerDown={(e) => { e.preventDefault(); pick({ name: text.trim(), province: "" }); }}
              className="cursor-pointer px-4 py-3 text-[0.875rem] font-medium text-brand"
            >
              {t("ใช้ “{q}” เป็นชื่อโรงเรียน", { q: text.trim() })}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
