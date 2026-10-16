"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Row = {
  id: string; code: string; name: string; email: string | null; phone: string | null;
  school: string | null; source: string; created_at: string; checkedInAt: string | null;
};
const FILTERS = [
  ["all", "ทั้งหมด"], ["out", "ยังไม่มา"], ["in", "เข้างานแล้ว"], ["form", "สมัครล่วงหน้า"], ["walkin", "Walk-in"],
] as const;
const time = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });

export default function ParticipantsTable({ loginNext }: { loginNext: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch(`/api/participants?q=${encodeURIComponent(q)}&filter=${filter}&limit=1000`);
    if (r.status === 401) { router.replace(`/login?next=${loginNext}`); return; }
    const j = await r.json();
    setRows(j.rows ?? []);
    setLoading(false);
  }, [q, filter, router, loginNext]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function manual(r: Row) {
    if (!confirm(`เช็คอินให้ ${r.name} ?`)) return;
    const station = (() => { try { return localStorage.getItem("oh69_station"); } catch { return null; } })();
    const res = await fetch("/api/checkin", { method: "POST", body: JSON.stringify({ participantId: r.id, station }) });
    const j = await res.json().catch(() => ({}));
    setMsg(j.status === "ok" ? `✓ เช็คอิน ${r.name} แล้ว` : j.status === "duplicate" ? `${r.name} เช็คอินไปแล้ว` : "ทำรายการไม่สำเร็จ");
    load();
  }

  const action = (r: Row) =>
    r.checkedInAt ? null : (
      <button onClick={() => manual(r)} className="btn min-h-10 px-4 text-[13px]">เช็คอิน</button>
    );

  const status = (r: Row) =>
    r.checkedInAt
      ? <span className="rounded-full bg-green-100 px-2.5 py-1 text-[12px] font-semibold text-green-700">เข้างานแล้ว {time(r.checkedInAt)}</span>
      : <span className="rounded-full bg-page px-2.5 py-1 text-[12px] font-semibold text-muted">ยังไม่มา</span>;
  const source = (r: Row) => (r.source === "walkin" ? "Walk-in" : "สมัครล่วงหน้า");

  return (
    <div className="rounded-3xl border border-line bg-white p-4 md:p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <input className="field lg:max-w-sm" placeholder="ค้นหาชื่อ / เบอร์ / อีเมล / รหัส" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:pb-0">
          {FILTERS.map(([k, label]) => (
            <button key={k} onClick={() => setFilter(k)}
              className={`shrink-0 rounded-full border px-4 py-2 text-[13px] font-semibold ${
                filter === k ? "border-brand bg-brand text-white" : "border-line bg-white text-ink"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {msg && <div className="mt-3 rounded-xl bg-orange-50 px-4 py-2.5 text-center text-[14px] font-semibold text-brand">{msg}</div>}
      <p className="mt-3 text-[13px] text-muted">{loading ? "กำลังโหลด..." : `พบ ${rows.length.toLocaleString("th-TH")} รายการ`}</p>

      {/* ตาราง (จอกว้าง) */}
      <div className="mt-2 hidden overflow-x-auto md:block">
        <table className="w-full text-left text-[14px]">
          <thead>
            <tr className="border-b border-line text-[12px] uppercase tracking-wide text-muted">
              <th className="py-3 pr-4 font-semibold">ชื่อ-นามสกุล</th>
              <th className="py-3 pr-4 font-semibold">ติดต่อ</th>
              <th className="py-3 pr-4 font-semibold">โรงเรียน</th>
              <th className="py-3 pr-4 font-semibold">ที่มา</th>
              <th className="py-3 pr-4 font-semibold">รหัส</th>
              <th className="py-3 pr-4 font-semibold">สถานะ</th>
              <th className="py-3 text-right font-semibold">เช็คอิน</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-line/70 last:border-0">
                <td className="py-3 pr-4 font-semibold">{r.name}</td>
                <td className="py-3 pr-4"><div>{r.phone ?? "-"}</div><div className="text-[12px] text-muted">{r.email ?? ""}</div></td>
                <td className="max-w-56 truncate py-3 pr-4">{r.school ?? "-"}</td>
                <td className="py-3 pr-4">{source(r)}</td>
                <td className="py-3 pr-4 font-mono text-[13px]">{r.code}</td>
                <td className="py-3 pr-4">{status(r)}</td>
                <td className="py-3 text-right">{action(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* การ์ด (มือถือ) */}
      <div className="mt-2 space-y-2 md:hidden">
        {rows.map((r) => (
          <div key={r.id} className="rounded-2xl border border-line p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate font-semibold">{r.name}</div>
                <div className="truncate text-[13px] text-muted">{r.phone ?? r.email ?? "-"}</div>
              </div>
              {status(r)}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-3 text-[12px] text-muted">
              <span>{r.school ?? "-"}</span><span>{source(r)}</span><span className="font-mono">{r.code}</span>
            </div>
            {!r.checkedInAt && <div className="mt-3">{action(r)}</div>}
          </div>
        ))}
      </div>
      {!loading && rows.length === 0 && <p className="py-10 text-center text-muted">ไม่พบรายการ</p>}
    </div>
  );
}
