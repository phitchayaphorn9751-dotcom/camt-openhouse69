"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { slotDisplay } from "@/lib/slot";
import ParticipantEditor, { EMPTY_EDITOR, type EditorData } from "@/components/admin/ParticipantEditor";
import type { Group } from "@/lib/groups";
import { confirmDialog, notify } from "@/lib/toast";

type Row = {
  id: string; code: string; name: string; email: string | null; phone: string | null;
  school: string | null; source: string; created_at: string; checkedInAt: string | null;
  province: string | null; level: string | null; grade: string | null; slot: string | null; slotKey: string | null; surveyDone: boolean; rewardClaimedAt: string | null; mailSentAt: string | null; groupIds: string[];
};
type Slot = { key: string; label: string; count: number };
const FILTERS = [
  ["all", "ทั้งหมด"], ["out", "ขาด"], ["in", "เข้างานแล้ว"], ["form", "สมัครล่วงหน้า"], ["walkin", "Walk-in"],
] as const;
const time = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
const GRID = "md:grid-cols-[48px_minmax(0,1.2fr)_minmax(0,1fr)_96px_96px_200px]";

/**
 * รายชื่อผู้เข้าร่วมแบบเช็คชื่อ: ค้นหา/กรอง + ปุ่ม "มา" (เช็คอินแมนนวล) และ "ขาด" (ยกเลิกเช็คอิน เฉพาะแอดมิน)
 * ใช้ร่วมกันทั้งสตาฟและแอดมิน
 */
export default function ParticipantsTable({ loginNext, canUndo, canManage = false, provinces = [], groups = [], initialGroup = "", initial }: { loginNext: string; canUndo: boolean; canManage?: boolean; provinces?: string[]; groups?: Group[]; initialGroup?: string; initial?: { rows: unknown[]; slots?: Slot[] } }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [slot, setSlot] = useState("");
  const [group, setGroup] = useState(initialGroup);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [bulkGroup, setBulkGroup] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [slots, setSlots] = useState<Slot[]>(initial?.slots ?? []);
  const [rows, setRows] = useState<Row[]>((initial?.rows ?? []) as Row[]);
  const [loading, setLoading] = useState(!initial);
  const [msg, setMsg] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const slotsLoaded = useRef(!!initial?.slots);
  const skipFirst = useRef(!!initial && !initialGroup);
  const [editor, setEditor] = useState<EditorData | null>(null);
  const [sheet, setSheet] = useState<Row | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch(`/api/participants?q=${encodeURIComponent(q)}&filter=${filter}&slot=${encodeURIComponent(slot)}&group=${encodeURIComponent(group)}${slotsLoaded.current ? "" : "&slots=1"}&limit=1000`);
    if (r.status === 401) { router.replace(`/login?next=${loginNext}`); return; }
    const j = await r.json();
    setRows(j.rows ?? []);
    if (j.slots) { setSlots(j.slots); slotsLoaded.current = true; }
    setLoading(false);
  }, [q, filter, slot, group, router, loginNext]);

  // หน้าเรนเดอร์ข้อมูลเริ่มต้นมาจากเซิร์ฟเวอร์แล้ว จึงข้ามการดึงซ้ำครั้งแรก
  useEffect(() => {
    if (skipFirst.current) { skipFirst.current = false; return; }
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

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

  async function sendMailTo(r: Row) {
    const res = await fetch("/api/admin/mail", { method: "POST", body: JSON.stringify({ mode: "one", id: r.id }) });
    const j = await res.json().catch(() => ({}));
    if (res.ok && j.sent > 0) notify("success", "ส่งอีเมลแล้ว", `${r.name} (${r.email})`);
    else notify("error", "ส่งอีเมลไม่สำเร็จ", j.error || j.failures?.[0]?.reason || r.name);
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

  const groupOf = (id: string) => groups.find((g) => g.id === id);
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  async function bulk(action: "add" | "remove" | "set") {
    const g = groupOf(bulkGroup);
    if (!g || picked.size === 0 || bulkBusy) return;
    const label = action === "add" ? "เพิ่มเข้ากลุ่ม" : action === "remove" ? "นำออกจากกลุ่ม" : "ย้ายมากลุ่ม";
    const detail = action === "set" ? "คนที่เลือกจะอยู่กลุ่มนี้กลุ่มเดียว (ออกจากกลุ่มอื่นทั้งหมด)" : action === "remove" ? "นำคนที่เลือกออกจากกลุ่มนี้ (ข้อมูลอื่นไม่หาย)" : "คนที่เลือกจะอยู่ในกลุ่มนี้เพิ่ม (กลุ่มเดิมไม่หาย)";
    if (!(await confirmDialog(`${label}?`, `${detail} · ${picked.size} คน`, { okLabel: label, highlight: g.label }))) return;
    setBulkBusy(true);
    const res = await fetch("/api/admin/groups/members", { method: "POST", body: JSON.stringify({ ids: [...picked], groupId: g.id, action }) });
    const j = await res.json().catch(() => ({}));
    if (res.ok) { notify("success", `${label}แล้ว`, `${picked.size} คน · ${g.label}`); setPicked(new Set()); await load(); }
    else notify("error", "ทำรายการไม่สำเร็จ", j.error);
    setBulkBusy(false);
  }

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
                filter === k ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink"}`}>
              {label}
            </button>
          ))}
        </div>
        {groups.length > 0 && (
          <select className="field md:max-w-md" value={group} onChange={(e) => { setGroup(e.target.value); setPicked(new Set()); }} aria-label="กรองตามกลุ่ม">
            <option value="">ทุกกลุ่ม</option>
            <option value="none">ผู้เข้าร่วมทั่วไป (ไม่มีกลุ่ม)</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
          </select>
        )}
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

      {canManage && groups.length > 0 && (
        <div className="card flex flex-wrap items-center gap-2 p-3 text-[0.875rem]">
          <button className="rounded-lg border border-line px-3 py-1.5 font-semibold" onClick={() => setPicked(picked.size === rows.length ? new Set() : new Set(rows.map((r) => r.id)))}>
            {picked.size === rows.length && rows.length > 0 ? "ล้างการเลือก" : `เลือกทั้งหมดที่แสดง (${rows.length})`}
          </button>
          <span className="text-muted">{picked.size ? `เลือกแล้ว ${picked.size} คน` : "ติ๊กเลือกคน แล้วจัดเข้ากลุ่มได้"}</span>
          {picked.size > 0 && (
            <>
              <select className="field !h-10 !w-auto !py-0" value={bulkGroup} onChange={(e) => setBulkGroup(e.target.value)} aria-label="เลือกกลุ่ม">
                <option value="">เลือกกลุ่ม...</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
              </select>
              <button disabled={!bulkGroup || bulkBusy} onClick={() => bulk("add")} className="btn !min-h-10 !px-4 !text-[0.8125rem]">เพิ่มเข้ากลุ่ม</button>
              <button disabled={!bulkGroup || bulkBusy} onClick={() => bulk("set")} className="btn btn-ghost !min-h-10 !px-4 !text-[0.8125rem]">ย้ายมากลุ่มนี้</button>
              <button disabled={!bulkGroup || bulkBusy} onClick={() => bulk("remove")} className="btn btn-ghost !min-h-10 !px-4 !text-[0.8125rem] !text-red-600">นำออกจากกลุ่ม</button>
            </>
          )}
        </div>
      )}

      <div className="card overflow-hidden">
        <div className={`hidden items-center gap-3 border-b border-line bg-surface-2 px-5 py-3 text-[0.8125rem] font-bold text-muted md:grid ${GRID}`}>
          <span>#</span><span>ชื่อ-สกุล</span><span>โรงเรียน</span><span className="text-center">เช็คอิน</span><span className="text-center">ประเมิน</span><span className="text-center">เช็คชื่อ</span>
        </div>

        {rows.map((r, i) => {
          const here = !!r.checkedInAt;
          const busy = busyId === r.id;
          return (
            <div
              key={r.id}
              className={`grid grid-cols-1 gap-2.5 border-b border-line/70 px-4 py-3.5 last:border-b-0 md:items-center md:gap-x-3 md:px-5 ${GRID}`}
            >
              <span className="hidden text-muted md:block">{i + 1}</span>

              <div className="min-w-0">
                <p className="flex items-start gap-2 break-words text-[0.9375rem] font-bold leading-snug md:text-base">
                  {canManage && groups.length > 0 && <input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} aria-label={`เลือก ${r.name}`} className="mt-1 h-4 w-4 shrink-0 accent-[#ff7a00]" />}
                  <span>{r.name}</span>
                </p>
                {r.groupIds.length > 0 && (
                  <p className="mt-1 flex flex-wrap gap-1">
                    {r.groupIds.map((id) => { const g = groupOf(id); return g ? <span key={id} className="rounded-full px-2 py-0.5 text-[0.6875rem] font-bold text-white" style={{ background: g.color }}>{g.label}</span> : null; })}
                  </p>
                )}
                {/* มือถือ: โรงเรียน + สถานะเช็คอิน/ประเมินใต้ชื่อ */}
                {r.school && <p className="mt-0.5 break-words text-[0.8125rem] leading-snug text-muted md:hidden">{r.school}</p>}
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[0.8125rem] md:hidden">
                  <span className={here ? "font-semibold text-ink" : "text-muted"}>{here ? <><b className="text-brand">✓</b> เช็คอินแล้ว</> : <b className="text-red-600">ขาด</b>}</span>
                  <span className={r.surveyDone ? "font-semibold text-ink" : "text-muted"}>{r.surveyDone ? <><b className="text-brand">✓</b> ประเมินแล้ว</> : "ประเมิน: ยังไม่ทำ"}</span>
                </p>
              </div>

              <div className="hidden min-w-0 truncate text-[0.875rem] text-muted md:block">{r.school ?? "–"}</div>
              <div className="hidden text-center text-[0.9375rem] md:block">{here ? <b className="text-brand">✓</b> : <b className="text-red-600">ขาด</b>}</div>
              <div className="hidden text-center text-[0.9375rem] md:block">{r.surveyDone ? <b className="text-brand">✓</b> : <span className="text-muted">–</span>}</div>

              <div className="flex items-center justify-end gap-2 md:justify-center">
                <button
                  onClick={() => !here && checkIn(r)} disabled={here || busy}
                  className={`h-9 min-w-14 rounded-[10px] bg-emerald-500 px-3 text-[0.8125rem] font-bold text-white shadow-sm active:scale-[.97] md:h-10 md:min-w-16 md:px-4 md:text-[0.875rem] ${here ? "cursor-default" : "hover:bg-emerald-600"} ${busy ? "opacity-60" : ""}`}
                >
                  มา
                </button>
                {canUndo && (
                  <button
                    onClick={() => undo(r)} disabled={!here || busy}
                    className="h-9 min-w-14 rounded-[10px] border border-line bg-surface px-3 text-[0.8125rem] font-bold text-muted enabled:text-red-600 enabled:hover:bg-red-50 disabled:opacity-50 md:h-10 md:min-w-16 md:px-4 md:text-[0.875rem]"
                  >
                    ขาด
                  </button>
                )}
                <button onClick={() => setSheet(r)} aria-label={`รายละเอียด ${r.name}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-line bg-surface text-muted hover:bg-slate-50 md:h-10 md:w-10">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>
                </button>
              </div>
            </div>
          );
        })}
        {!loading && rows.length === 0 && <p className="py-10 text-center text-muted">ไม่พบรายการ</p>}
      </div>

      {sheet && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-900/55 p-4 backdrop-blur-sm" onClick={() => setSheet(null)}>
          <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-2xl bg-surface shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="border-b border-line px-5 py-4 text-center">
              <p className="break-words text-[1.0625rem] font-extrabold leading-snug">{sheet.name}</p>
              <p className="mt-0.5 font-mono text-[0.8125rem] tracking-widest text-muted">{sheet.code}</p>
            </div>
            <dl className="space-y-2 px-5 py-4 text-[0.875rem]">
              {([
                ["โรงเรียน", sheet.school ? (sheet.province ? `${sheet.school} (${sheet.province})` : sheet.school) : ""],
                ["ระดับชั้น", [sheet.level, sheet.grade].filter(Boolean).join(" ")],
                ["เบอร์โทร", sheet.phone ?? ""],
                ["อีเมล", sheet.email ?? ""],
                ["รอบเยี่ยมชม", sheet.slot ? slotDisplay(sheet.slot, sheet.slotKey) : ""],
                ["กลุ่ม", sheet.groupIds.map((id) => groupOf(id)?.label).filter(Boolean).join(" · ")],
                ["ที่มา", sheet.source === "walkin" ? "Walk-in" : sheet.source === "admin" ? "แอดมินเพิ่ม" : "สมัครล่วงหน้า"],
                ["เช็คอิน", sheet.checkedInAt ? `${time(sheet.checkedInAt)} น.` : "ขาด"],
                ["แบบประเมิน", sheet.surveyDone ? "ทำแล้ว" : "ยังไม่ทำ"],
                ["รับของที่ระลึก", sheet.rewardClaimedAt ? `รับแล้ว ${time(sheet.rewardClaimedAt)} น.` : "ยังไม่รับ"],
                ["อีเมลตั๋ว", sheet.email && sheet.source !== "walkin" ? (sheet.mailSentAt ? `ส่งแล้ว ${new Date(sheet.mailSentAt).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" })}` : "ยังไม่ส่ง") : ""],
              ] as const).filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="shrink-0 text-muted">{k}</dt>
                  <dd className="break-words text-right font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-line p-2">
              {canManage && (
                <>
                  <button onClick={() => openEdit(sheet)} className="block w-full rounded-xl px-4 py-3 text-left text-[0.9375rem] font-semibold hover:bg-slate-50">แก้ไขข้อมูล</button>
                  {sheet.email && (
                    <button onClick={() => { const r = sheet; setSheet(null); sendMailTo(r); }} className="block w-full rounded-xl px-4 py-3 text-left text-[0.9375rem] font-semibold hover:bg-slate-50">ส่งอีเมลตั๋วให้คนนี้</button>
                  )}
                  {sheet.rewardClaimedAt && (
                    <button onClick={() => { const r = sheet; setSheet(null); unclaim(r); }} className="block w-full rounded-xl px-4 py-3 text-left text-[0.9375rem] font-semibold text-amber-700 hover:bg-amber-50">ยกเลิกสถานะรับของ</button>
                  )}
                  <button onClick={() => remove(sheet)} className="block w-full rounded-xl px-4 py-3 text-left text-[0.9375rem] font-semibold text-red-600 hover:bg-red-50">ลบผู้เข้าร่วม</button>
                </>
              )}
              <button onClick={() => setSheet(null)} className="block w-full rounded-xl px-4 py-3 text-left text-[0.9375rem] text-muted hover:bg-slate-50">ปิด</button>
            </div>
          </div>
        </div>
      )}
      {editor && <ParticipantEditor initial={editor} provinces={provinces} onClose={() => setEditor(null)} onSaved={() => { setEditor(null); load(); }} />}
    </div>
  );
}
