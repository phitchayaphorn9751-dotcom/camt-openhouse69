"use client";
import { useEffect, useRef, useState } from "react";

type School = { name: string; province: string };

/** ช่องกรอกโรงเรียน: พิมพ์แล้วมีรายการให้กดเลือก (พิมพ์เองได้ถ้าไม่พบ) */
export default function SchoolAutocomplete({ name }: { name: string }) {
  const [value, setValue] = useState("");
  const [results, setResults] = useState<School[]>([]);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    const off = (e: Event) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, []);

  function change(next: string) {
    setValue(next); setHi(-1);
    if (timer.current) clearTimeout(timer.current);
    const q = next.trim();
    if (!q) { setResults([]); setOpen(false); return; }
    const mine = ++seq.current;
    timer.current = setTimeout(async () => {
      try {
        const r = await fetch(`/api/schools/search?q=${encodeURIComponent(q)}`);
        const data: School[] = await r.json();
        if (mine !== seq.current) return; // ข้ามผลลัพธ์ของคำค้นเก่า
        setResults(data); setOpen(data.length > 0);
      } catch { setResults([]); setOpen(false); }
    }, 200);
  }

  function pick(s: School) { setValue(s.name); setResults([]); setOpen(false); setHi(-1); }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => (h + 1) % results.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => (h <= 0 ? results.length - 1 : h - 1)); }
    else if (e.key === "Enter" && hi >= 0) { e.preventDefault(); pick(results[hi]); }
    else if (e.key === "Escape") setOpen(false);
  }

  return (
    <div ref={box} className="relative">
      <input
        className="field" type="text" autoComplete="off" role="combobox" aria-controls="school-listbox" aria-expanded={open} aria-autocomplete="list"
        value={value} onChange={(e) => change(e.target.value)} onKeyDown={onKey}
        onFocus={() => results.length > 0 && setOpen(true)} placeholder="พิมพ์เพื่อค้นหาชื่อโรงเรียน..."
      />
      <input type="hidden" name={name} value={value} />
      {open && (
        <ul id="school-listbox" role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-2xl border border-line bg-white p-1.5 shadow-xl">
          {results.map((s, i) => (
            <li
              key={`${s.name}-${s.province}`} role="option" aria-selected={i === hi}
              onPointerDown={(e) => { e.preventDefault(); pick(s); }} onMouseEnter={() => setHi(i)}
              className={`cursor-pointer rounded-xl px-3 py-2.5 text-sm ${i === hi ? "bg-orange-50" : ""}`}
            >
              {s.name}
              {s.province && <span className="ml-1.5 text-muted">({s.province})</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
