"use client";
import { useState } from "react";
import Icon from "./Icon";

/** ส่งออก CSV: เลือกทั้งหมด / ผู้เข้าร่วมทั่วไป (ไม่มีกลุ่ม) / แต่ละกลุ่ม แล้วกดดาวน์โหลด */
export default function ExportMenu({ groups, initial = "" }: { groups: { id: string; label: string }[]; initial?: string }) {
  const [sel, setSel] = useState(initial);
  const href = sel ? `/api/export?group=${encodeURIComponent(sel)}` : "/api/export";
  return (
    <div className="flex flex-wrap items-center gap-2">
      {groups.length > 0 && (
        <select value={sel} onChange={(e) => setSel(e.target.value)} aria-label="เลือกกลุ่มที่จะส่งออก" className="min-h-11 rounded-xl border border-line bg-surface px-3 text-[0.875rem] font-semibold">
          <option value="">ทุกกลุ่ม (มีคอลัมน์กลุ่ม)</option>
          <option value="none">ผู้เข้าร่วมทั่วไป (ไม่มีกลุ่ม)</option>
          {groups.map((g) => <option key={g.id} value={g.id}>เฉพาะกลุ่ม {g.label}</option>)}
        </select>
      )}
      <a href={href} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[0.875rem] font-semibold shadow-sm hover:bg-page">
        <Icon name="download" size={18} /> Export
      </a>
    </div>
  );
}
