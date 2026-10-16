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

/** รายชื่อผู้เข้าร่วมแบบการ์ดรายคน + ค้นหา/กรอง + เช็คอินแมนนวล (ใช้ร่วมกันทั้งสตาฟและแอดมิน) */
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

  return (
    <div className="space-y-3">
      <div className="card space-y-3 p-4 md:p-5">
        <input className="field md:max-w-md" placeholder="ค้นหาชื่อ / เบอร์ / อีเมล / รหัส" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {FILTERS.map(([k, label]) => (
            <button key={k} onClick={() => setFilter(k)}
              className={`shrink-0 rounded-[10px] border px-4 py-2 text-[14px] font-semibold ${
                filter === k ? "border-brand bg-brand text-white" : "border-line bg-white text-ink"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="card px-4 py-3 text-center text-[14px] font-semibold text-brand">{msg}</div>}
      <p className="px-1 text-[13px] text-muted">{loading ? "กำลังโหลด..." : `พบ ${rows.length.toLocaleString("th-TH")} รายการ`}</p>

      <div className="grid gap-3 xl:grid-cols-2">
        {rows.map((r) => (
          <div key={r.id} className="card flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <div className="truncate font-bold">{r.name}</div>
              <div className="truncate text-[14px] text-muted">{r.phone ?? r.email ?? "-"} · {r.code}</div>
              {r.school && <div className="truncate text-[13px] text-muted">{r.school}</div>}
              <div className="mt-1.5 flex flex-wrap gap-2 text-[12px] font-semibold">
                <span className="rounded-md bg-page px-2 py-0.5">{r.source === "walkin" ? "Walk-in" : "สมัครล่วงหน้า"}</span>
                {r.checkedInAt && <span className="rounded-md bg-green-100 px-2 py-0.5 text-green-700">เข้างานแล้ว {time(r.checkedInAt)} น.</span>}
              </div>
            </div>
            {!r.checkedInAt && <button onClick={() => manual(r)} className="btn min-h-11 px-4 text-[14px]">เช็คอิน</button>}
          </div>
        ))}
      </div>
      {!loading && rows.length === 0 && <p className="py-10 text-center text-muted">ไม่พบรายการ</p>}
    </div>
  );
}
