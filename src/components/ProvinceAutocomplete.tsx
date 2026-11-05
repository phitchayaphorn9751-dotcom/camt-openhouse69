"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";

/** ช่องเลือกจังหวัดแบบพิมพ์ค้นหา: พิมพ์ตัวอักษรแล้วรายการกรองตาม (ต้องเลือกจากรายการ) */
export default function ProvinceAutocomplete({ provinces, value, onChange, invalid = false }: { provinces: string[]; value: string; onChange: (v: string) => void; invalid?: boolean }) {
  const { t } = useLang();
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const off = (e: Event) => {
      if (box.current && !box.current.contains(e.target as Node)) {
        setOpen(false);
        setText(value); // ไม่ได้เลือกจากรายการ → กลับเป็นค่าที่เลือกไว้
      }
    };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [value]);

  const list = useMemo(() => {
    const q = text.trim();
    if (!q || q === value) return provinces;
    return provinces.filter((p) => p.includes(q));
  }, [text, value, provinces]);

  function pick(p: string) { onChange(p); setText(p); setOpen(false); setHi(-1); }
  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setHi((h) => Math.min(list.length - 1, h + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(0, h - 1)); }
    else if (e.key === "Enter" && open && list.length) { e.preventDefault(); pick(list[hi >= 0 ? hi : 0]); }
    else if (e.key === "Escape") setOpen(false);
  }

  return (
    <div ref={box} className="relative">
      <input
        className="field" style={invalid ? { borderColor: "#dc2626" } : undefined} type="text" autoComplete="off" role="combobox"
        aria-expanded={open} aria-controls="province-listbox" aria-autocomplete="list" placeholder={t("พิมพ์เพื่อค้นหาจังหวัด...")}
        value={text}
        onChange={(e) => { setText(e.target.value); setOpen(true); setHi(-1); if (value && e.target.value !== value) onChange(""); }}
        onFocus={() => setOpen(true)} onKeyDown={onKey}
      />
      {open && (
        <ul id="province-listbox" role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-line bg-surface shadow-xl">
          {list.length === 0 && <li className="px-4 py-3 text-[0.875rem] text-muted">{t("ไม่พบจังหวัดที่ตรงกับ “{q}”", { q: text })}</li>}
          {list.map((p, i) => (
            <li
              key={p} role="option" aria-selected={p === value}
              onPointerDown={(e) => { e.preventDefault(); pick(p); }} onMouseEnter={() => setHi(i)}
              className={`cursor-pointer border-b border-line px-4 py-3 text-[0.9375rem] last:border-0 ${i === hi ? "bg-orange-50" : ""} ${p === value ? "font-bold text-brand" : ""}`}
            >
              {p}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
