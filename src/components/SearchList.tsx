"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Row = {
  id: string; code: string; name: string; email: string | null; phone: string | null;
  school: string | null; source: string; checkedInAt: string | null;
};
const FILTERS = [
  ["all", "ทั้งหมด"], ["out", "ยังไม่มา"], ["in", "เข้างานแล้ว"], ["form", "สมัครล่วงหน้า"], ["walkin", "Walk-in"],
] as const;

export default function SearchList() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch(`/api/participants?q=${encodeURIComponent(q)}&filter=${filter}`);
    if (r.status === 401) { router.replace("/login?next=/search"); return; }
    const j = await r.json();
    setRows(j.rows ?? []);
    setLoading(false);
  }, [q, filter, router]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function manual(row: Row) {
    if (!confirm(`เช็คอินให้ ${row.name} ?`)) return;
    const station = (() => { try { return localStorage.getItem("oh69_station"); } catch { return null; } })();
    const r = await fetch("/api/checkin", { method: "POST", body: JSON.stringify({ participantId: row.id, station }) });
    const j = await r.json();
    setMsg(j.status === "ok" ? `✓ เช็คอิน ${row.name} แล้ว` : j.status === "duplicate" ? `${row.name} เช็คอินไปแล้ว` : "ทำรายการไม่สำเร็จ");
    load();
  }

  return (
    <div className="space-y-3">
      <div className="card space-y-3 p-4">
        <input className="field" placeholder="ค้นหาชื่อ / เบอร์ / อีเมล / รหัส" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {FILTERS.map(([k, label]) => (
            <button key={k} onClick={() => setFilter(k)}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-bold ${
                filter === k ? "border-brand bg-brand text-white" : "border-line bg-white text-ink"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {msg && <div className="rounded-2xl bg-white p-3 text-center font-bold shadow">{msg}</div>}
      <div className="space-y-2">
        {loading && rows.length === 0 && <p className="py-6 text-center text-muted">กำลังโหลด...</p>}
        {!loading && rows.length === 0 && <p className="py-6 text-center text-muted">ไม่พบรายการ</p>}
        {rows.map((r) => (
          <div key={r.id} className="card flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <div className="truncate font-bold">{r.name}</div>
              <div className="truncate text-sm text-muted">{r.phone ?? r.email ?? "-"} · {r.code}</div>
              <div className="mt-1 flex gap-2 text-xs font-bold">
                <span className="rounded-full bg-page px-2 py-0.5">{r.source === "walkin" ? "Walk-in" : "สมัครล่วงหน้า"}</span>
                {r.checkedInAt && <span className="rounded-full bg-green-100 px-2 py-0.5 text-green-700">เข้างานแล้ว</span>}
              </div>
            </div>
            {!r.checkedInAt && <button onClick={() => manual(r)} className="btn min-h-11 px-4 text-sm">เช็คอิน</button>}
          </div>
        ))}
      </div>
    </div>
  );
}
