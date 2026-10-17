"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { slotDisplay } from "@/lib/slot";
import ParticipantEditor, { EMPTY_EDITOR, type EditorData } from "@/components/admin/ParticipantEditor";
import { confirmDialog, notify } from "@/lib/toast";

type Row = {
  id: string; code: string; name: string; email: string | null; phone: string | null;
  school: string | null; source: string; created_at: string; checkedInAt: string | null;
  province: string | null; level: string | null; grade: string | null; slot: string | null; slotKey: string | null; surveyDone: boolean; rewardClaimedAt: string | null;
};
type Slot = { key: string; label: string; count: number };
const FILTERS = [
  ["all", "ทั้งหมด"], ["out", "ยังไม่มา"], ["in", "เข้างานแล้ว"], ["form", "สมัครล่วงหน้า"], ["walkin", "Walk-in"],
] as const;
const time = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
const GRID = "md:grid-cols-[48px_minmax(0,1fr)_110px_190px]";

/**
 * รายชื่อผู้เข้าร่วมแบบเช็คชื่อ: ค้นหา/กรอง + ปุ่ม "มา" (เช็คอินแมนนวล) และ "ขาด" (ยกเลิกเช็คอิน เฉพาะแอดมิน)
 * ใช้ร่วมกันทั้งสตาฟและแอดมิน
 */
export default function ParticipantsTable({ loginNext, canUndo, canManage = false }: { loginNext: string; canUndo: boolean; canManage?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [slot, setSlot] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorData | null>(null);
  const [sheet, setSheet] = useState<Row | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch(`/api/participants?q=${encodeURIComponent(q)}&filter=${filter}&slot=${encodeURIComponent(slot)}&slots=1&limit=1000`);
    if (r.status === 401) { router.replace(`/login?next=${loginNext}`); return; }
    const j = await r.json();
    setRows(j.rows ?? []);
    setSlots(j.slots ?? []);
    setLoading(false);
  }, [q, filter, slot, router, loginNext]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function checkIn(r: Row) {
    if (busyId) return;
    setBusyId(r.id);
    const res = await fetch("/api/checkin", { method: "POST", body: JSON.stringify({ participantId: r.id }) });
    const j = await res.json().catch(() => ({}));
    setMsg(j.status === "ok" ? `✓ เช็คอิน ${r.name} แล้ว` : j.status === "duplicate" ? `${r.name} เช็คอินไปแล้ว` : "ทำรายการไม่สำเร็จ");
    if (j.status === "ok") notify("success", "เช็คอินสำเร็จ", r.name);
    else if (j.status === "duplicate") notify("warn", "เช็คอินไปแล้ว", r.name);
    else notify("error", "ทำรายการไม่สำเร็จ", r.name);
    await load();
    setBusyId(null);
  }

  async function undo(r: Row) {
    if (busyId || !(await confirmDialog("ยกเลิกการเช็คอิน?", undefined, { okLabel: "ยกเลิกเช็คอิน", danger: true, highlight: r.name }))) return;
    setBusyId(r.id);
    const res = await fetch("/api/checkin", { method: "DELETE", body: JSON.stringify({ participantId: r.id }) });
    setMsg(res.ok ? `ยกเลิกการเช็คอินของ ${r.name} แล้ว` : "ยกเลิกไม่สำเร็จ");
    if (res.ok) notify("success", "ยกเลิกการเช็คอินแล้ว", r.name);
    else notify("error", "ยกเลิกไม่สำเร็จ", r.name);
    await load();
    setBusyId(null);
  }

  async function unclaim(r: Row) {
    if (busyId || !(await confirmDialog("ยกเลิกสถานะรับของที่ระลึก?", undefined, { okLabel: "ยกเลิกสถานะ", danger: true, highlight: r.name }))) return;
    setBusyId(r.id);
    const res = await fetch("/api/reward/claim", { method: "DELETE", body: JSON.stringify({ participantId: r.id }) });
    if (res.ok) notify("success", "ยกเลิกสถานะรับของแล้ว", r.name);
    else notify("error", "ยกเลิกไม่สำเร็จ", r.name);
    await load();
    setBusyId(null);
  }

  function openEdit(r: Row) {
    setSheet(null);
    setEditor({ id: r.id, name: r.name, email: r.email ?? "", phone: r.phone ?? "", school: r.school ?? "", province: r.province ?? "", level: r.level ?? "", grade: r.grade ?? "", slot: r.slot ?? "" });
  }

  async function remove(r: Row) {
    setSheet(null);
    if (busyId || !(await confirmDialog("ลบผู้เข้าร่วมคนนี้?", "ข้อมูลเช็คอินและแบบประเมินของคนนี้จะถูกลบด้วย ย้อนกลับไม่ได้", { okLabel: "ลบ", danger: true, highlight: r.name }))) return;
    setBusyId(r.id);
    const res = await fetch(`/api/participants/${r.id}`, { method: "DELETE" });
    if (res.ok) notify("success", "ลบผู้เข้าร่วมแล้ว", r.name);
    else notify("error", "ลบไม่สำเร็จ", r.name);
    await load();
    setBusyId(null);
  }

  const timeBadge = (r: Row) =>
    r.checkedInAt
      ? <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-[0.8125rem] font-bold text-emerald-700">{time(r.checkedInAt)}</span>
      : <span className="text-muted">-</span>;

  const checkedCount = rows.filter((r) => r.checkedInAt).length;

  return (
    <div className="space-y-3">
      <div className="card space-y-3 p-4 md:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <input className="field min-w-0 flex-1 md:max-w-md" placeholder="ค้นหาชื่อ / เบอร์ / อีเมล / รหัส / โรงเรียน" value={q} onChange={(e) => setQ(e.target.value)} />
          {canManage && <button onClick={() => setEditor(EMPTY_EDITOR)} className="btn !min-h-12 shrink-0 !px-4 !text-[0.875rem]">+ เพิ่ม</button>}
        </div>
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {FILTERS.map(([k, label]) => (
            <button key={k} onClick={() => setFilter(k)}
              className={`shrink-0 rounded-[10px] border px-4 py-2 text-[0.875rem] font-semibold ${
                filter === k ? "border-brand bg-brand text-white" : "border-line bg-white text-ink"}`}>
              {label}
            </button>
          ))}
        </div>
        {slots.length > 0 && (
          <select className="field md:max-w-md" value={slot} onChange={(e) => setSlot(e.target.value)} aria-label="กรองตามรอบเวลา">
            <option value="">ทุกรอบเวลาเยี่ยมชม</option>
            {slots.map((x) => <option key={x.key} value={x.key}>{slotDisplay(x.label, x.key)} ({x.count} คน)</option>)}
          </select>
        )}
      </div>

      {msg && <div className="card px-4 py-3 text-center text-[0.875rem] font-semibold text-brand">{msg}</div>}
      <p className="px-1 text-[0.8125rem] text-muted">
        {loading ? "กำลังโหลด..." : `พบ ${rows.length.toLocaleString("th-TH")} รายการ · มาแล้ว ${checkedCount.toLocaleString("th-TH")}`}
      </p>

      <div className="card overflow-hidden">
        <div className={`hidden items-center gap-3 border-b border-line bg-[#f8fafc] px-5 py-3 text-[0.8125rem] font-bold text-muted md:grid ${GRID}`}>
          <span>#</span><span>ชื่อ-สกุล</span><span className="text-center">เวลา</span><span className="text-center">เช็คชื่อ</span>
        </div>

        {rows.map((r, i) => {
          const here = !!r.checkedInAt;
          const busy = busyId === r.id;
          return (
            <div
              key={r.id}
              className={`grid grid-cols-1 gap-2.5 border-b border-line/70 px-4 py-3.5 last:border-b-0 md:items-center md:gap-x-3 md:px-5 ${GRID} ${here ? "bg-emerald-50/70" : ""}`}
            >
              <span className="hidden text-muted md:block">{i + 1}</span>

              <div className="min-w-0">
                <p className="break-words text-[0.9375rem] font-bold leading-snug md:text-base">{r.name}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md border border-orange-100 bg-orange-50 px-2 py-0.5 text-[0.75rem] font-bold text-orange-600">
                    {r.source === "walkin" ? "Walk-in" : "สมัครล่วงหน้า"}
                  </span>
                  {r.surveyDone && <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[0.75rem] font-bold text-emerald-700">ประเมินแล้ว</span>}
                  {r.rewardClaimedAt && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[0.75rem] font-bold text-amber-700">
                      รับของแล้ว {time(r.rewardClaimedAt)}
                      {canUndo && (
                        <button onClick={() => unclaim(r)} aria-label="ยกเลิกสถานะรับของ" className="ml-0.5 rounded px-1 text-amber-700/70 hover:bg-amber-100 hover:text-red-600">✕</button>
                      )}
                    </span>
                  )}
                  {r.slot && (
                    <span className="rounded-md border border-sky-100 bg-sky-50 px-2 py-0.5 text-[0.75rem] font-bold text-sky-700">
                      {slotDisplay(r.slot, r.slotKey)}
                    </span>
                  )}
                </div>
                <p className="mt-1 break-words text-[0.8125rem] leading-snug text-muted md:truncate">
                  {[r.school && (r.province ? `${r.school} (${r.province})` : r.school), r.phone ?? r.email, r.code].filter(Boolean).join(" · ")}
                </p>
              </div>

              <div className="hidden justify-center md:flex">{timeBadge(r)}</div>

              <div className="flex items-center gap-2 md:justify-center">
                {here && <span className="mr-auto md:hidden">{timeBadge(r)}</span>}
                <div className="ml-auto flex items-center gap-2 md:ml-0">
                  <button
                    onClick={() => !here && checkIn(r)} disabled={here || busy}
                    className={`h-9 min-w-14 rounded-[10px] bg-emerald-500 px-3 text-[0.8125rem] font-bold text-white shadow-sm active:scale-[.97] md:h-10 md:min-w-16 md:px-4 md:text-[0.875rem] ${here ? "cursor-default" : "hover:bg-emerald-600"} ${busy ? "opacity-60" : ""}`}
                  >
                    มา
                  </button>
                  {canUndo && (
                    <button
                      onClick={() => undo(r)} disabled={!here || busy}
                      className="h-9 min-w-14 rounded-[10px] border border-line bg-white px-3 text-[0.8125rem] font-bold text-muted enabled:text-red-600 enabled:hover:bg-red-50 disabled:opacity-50 md:h-10 md:min-w-16 md:px-4 md:text-[0.875rem]"
                    >
                      ขาด
                    </button>
                  )}
                  {canManage && (
                    <button onClick={() => setSheet(r)} aria-label={`จัดการ ${r.name}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-line bg-white text-muted hover:bg-slate-50 md:h-10 md:w-10">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {!loading && rows.length === 0 && <p className="py-10 text-center text-muted">ไม่พบรายการ</p>}
      </div>

      {sheet && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-900/55 p-4 backdrop-blur-sm" onClick={() => setSheet(null)}>
          <div className="w-full max-w-xs overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="border-b border-line px-5 py-4 text-center">
              <p className="truncate text-[1rem] font-extrabold">{sheet.name}</p>
              <p className="truncate text-[0.75rem] text-muted">{[sheet.school, sheet.code].filter(Boolean).join(" · ")}</p>
            </div>
            <div className="p-2">
              <button onClick={() => openEdit(sheet)} className="block w-full rounded-xl px-4 py-3 text-left text-[0.9375rem] font-semibold hover:bg-slate-50">แก้ไขข้อมูล</button>
              <button onClick={() => remove(sheet)} className="block w-full rounded-xl px-4 py-3 text-left text-[0.9375rem] font-semibold text-red-600 hover:bg-red-50">ลบผู้เข้าร่วม</button>
              <button onClick={() => setSheet(null)} className="block w-full rounded-xl px-4 py-3 text-left text-[0.9375rem] text-muted hover:bg-slate-50">ยกเลิก</button>
            </div>
          </div>
        </div>
      )}
      {editor && <ParticipantEditor initial={editor} onClose={() => setEditor(null)} onSaved={() => { setEditor(null); load(); }} />}
    </div>
  );
}
