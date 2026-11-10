"use client";
import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";

const btn = "inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[0.875rem] font-semibold shadow-sm hover:bg-page";

/** ส่งออก CSV: กด Export แล้วเลือกตอนนั้นเลยว่าจะรวมทุกคน / ผู้เข้าร่วมทั่วไป (ไม่มีกลุ่ม) / กลุ่มใดกลุ่มหนึ่ง */
export default function ExportMenu({ groups }: { groups: { id: string; label: string; color?: string }[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  // ยังไม่มีกลุ่ม: ดาวน์โหลดตรงๆ ไม่ต้องเลือก
  if (!groups.length) return <a href="/api/export" className={btn}><Icon name="download" size={18} /> Export</a>;

  const item = "flex w-full items-center gap-2.5 px-4 py-3 text-left text-[0.9375rem] font-semibold hover:bg-page";
  const go = (g: string) => `/api/export${g ? `?group=${encodeURIComponent(g)}` : ""}`;
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open} className={btn}>
        <Icon name="download" size={18} /> Export <span aria-hidden className="text-muted">▾</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-72 max-w-[85vw] overflow-hidden rounded-2xl border border-line bg-surface shadow-lg">
          <p className="border-b border-line px-4 py-2.5 text-[0.8125rem] font-bold text-muted">เลือกข้อมูลที่จะส่งออก</p>
          <a role="menuitem" href={go("")} onClick={() => setOpen(false)} className={item}>📋 รวมทุกคน <span className="ml-auto text-[0.75rem] font-normal text-muted">มีคอลัมน์กลุ่ม</span></a>
          <a role="menuitem" href={go("none")} onClick={() => setOpen(false)} className={`${item} border-t border-line`}><i className="h-3 w-3 shrink-0 rounded-full bg-slate-400" /> ผู้เข้าร่วมทั่วไป <span className="ml-auto text-[0.75rem] font-normal text-muted">ไม่มีกลุ่ม</span></a>
          {groups.map((g) => (
            <a key={g.id} role="menuitem" href={go(g.id)} onClick={() => setOpen(false)} className={`${item} border-t border-line`}>
              <i className="h-3 w-3 shrink-0 rounded-full" style={{ background: g.color ?? "#ff7a00" }} /> <span className="min-w-0 truncate">กลุ่ม {g.label}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
