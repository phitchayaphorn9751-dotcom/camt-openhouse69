"use client";
import { useEffect, useState } from "react";
import SurveyForm from "@/components/SurveyForm";
import Icon from "@/components/admin/Icon";
import type { Answers, Survey } from "@/lib/survey";
import { confirmDialog, notify } from "@/lib/toast";

type Row = { id: string; code: string; name: string; school: string | null; email: string | null; checkedIn: boolean; surveyDone: boolean; prize: string | null; redeemedAt: string | null };

/**
 * ช่วยรับรางวัลแทนผู้เข้าร่วมที่ล็อกอิน Google ไม่ได้: ค้นชื่อ → ทำแบบประเมินให้ → สุ่มรางวัล → ยืนยันส่งมอบ
 * ใช้กฎเดียวกับที่ผู้เข้าร่วมกดเอง (ต้องเช็คอิน · ทำได้ครั้งเดียว · ตัดสต็อกตามเดิม) และจดว่าเจ้าหน้าที่เป็นผู้ช่วยทำ
 */
export default function PrizeHelpDesk() {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState("");
  const [svy, setSvy] = useState<{ row: Row; survey: Survey } | null>(null);

  async function search(term: string) {
    const r = await fetch(`/api/prize/desk?q=${encodeURIComponent(term)}`, { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { setRows(j.rows ?? []); setSearched(true); }
  }
  // ค้นอัตโนมัติเมื่อพิมพ์ตั้งแต่ 2 ตัวอักษร
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { const t = setTimeout(() => { setRows([]); setSearched(false); }, 0); return () => clearTimeout(t); }
    const t = setTimeout(() => { void search(term); }, 300);
    return () => clearTimeout(t);
  }, [q]);

  async function post(row: Row, action: "survey" | "draw" | "claim", answers?: Answers) {
    const r = await fetch("/api/prize/desk", { method: "POST", body: JSON.stringify({ id: row.id, action, answers }) });
    const j = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, error: j.error as string | undefined, body: j };
  }

  async function openSurvey(row: Row) {
    setBusy(row.id + "s");
    const r = await fetch("/api/prize/desk?survey=1", { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    setBusy("");
    if (!r.ok) return notify("error", "โหลดแบบประเมินไม่สำเร็จ");
    if (!j.survey?.enabled) return notify("info", "ขณะนี้ยังไม่เปิดแบบประเมิน", "ไม่ต้องทำแบบประเมิน สุ่มรางวัลได้เลย");
    setSvy({ row, survey: j.survey as Survey });
  }

  async function draw(row: Row) {
    if (!(await confirmDialog("สุ่มรางวัลให้น้อง?", "สุ่มได้ครั้งเดียว ระบบตัดสต็อกทันที", { highlight: row.name, okLabel: "สุ่มเลย" }))) return;
    setBusy(row.id + "d");
    const r = await post(row, "draw");
    setBusy("");
    if (!r.ok) return notify("error", "สุ่มรางวัลไม่สำเร็จ", r.body.soldOut ?? r.error);
    notify("success", `ได้ ${r.body.prize?.label ?? "รางวัล"}`, row.name);
    await search(q.trim());
  }

  async function claim(row: Row) {
    if (!(await confirmDialog("ยืนยันส่งมอบของรางวัล?", "กดแล้วบันทึกว่ารับของแล้ว (เหมือนฉีกตั๋ว) ใช้ซ้ำไม่ได้", { highlight: `${row.name} · ${row.prize}`, okLabel: "ส่งมอบแล้ว" }))) return;
    setBusy(row.id + "c");
    const r = await post(row, "claim");
    setBusy("");
    if (!r.ok) return notify("error", "บันทึกไม่สำเร็จ", r.error);
    notify("success", "บันทึกการส่งมอบแล้ว", row.name);
    await search(q.trim());
  }

  const btn = "rounded-lg px-3 py-1.5 text-[0.8125rem] font-bold disabled:opacity-50";
  return (
    <section className="card p-4 md:p-5">
      <h2 className="text-[1rem] font-extrabold md:text-lg">ช่วยรับรางวัล <span className="text-[0.8125rem] font-semibold text-muted">สำหรับน้องที่ล็อกอิน Google ไม่ได้</span></h2>
      <p className="mt-0.5 text-[0.8125rem] text-muted">ค้นชื่อน้อง → ทำแบบประเมินให้ → สุ่มรางวัล → ส่งมอบ (ต้องเช็คอินแล้วเท่านั้น)</p>
      <div className="relative mt-3">
        <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="พิมพ์ชื่อ อีเมล หรือรหัสบัตร (อย่างน้อย 2 ตัวอักษร)" className="w-full rounded-xl border border-line bg-surface py-2.5 pl-9 pr-3 text-[0.9375rem] outline-none focus:border-brand" />
      </div>
      {searched && !rows.length && <p className="mt-3 text-[0.875rem] text-muted">ไม่พบรายชื่อที่ตรงกับ “{q.trim()}”</p>}
      <div className="mt-3 space-y-2">
        {rows.map((r) => (
          <div key={r.id} className="rounded-xl border border-line bg-surface-2 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[0.9375rem] font-bold">{r.name} <span className="font-mono text-[0.75rem] font-semibold text-muted">{r.code}</span></p>
                <p className="truncate text-[0.75rem] text-muted">{r.school ?? "—"}{r.email ? ` · ${r.email}` : ""}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[0.6875rem] font-bold">
                <span className={`rounded-full px-2 py-0.5 ${r.checkedIn ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}>{r.checkedIn ? "เช็คอินแล้ว" : "ยังไม่เช็คอิน"}</span>
                <span className={`rounded-full px-2 py-0.5 ${r.surveyDone ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{r.surveyDone ? "ประเมินแล้ว" : "ยังไม่ประเมิน"}</span>
                {r.prize && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-violet-700">ได้ {r.prize}</span>}
                {r.redeemedAt && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-700">ส่งมอบแล้ว</span>}
              </div>
            </div>
            {!r.checkedIn ? (
              <p className="mt-2 text-[0.8125rem] text-red-600">ยังไม่ได้เช็คอิน ให้ไปเช็คอินที่จุดลงทะเบียนก่อน แล้วจึงมารับรางวัลได้</p>
            ) : r.redeemedAt ? null : (
              <div className="mt-2 flex flex-wrap gap-2">
                {!r.surveyDone && <button disabled={!!busy} onClick={() => void openSurvey(r)} className={`${btn} border border-line bg-surface hover:bg-page`}>📝 ทำแบบประเมิน</button>}
                {!r.prize && <button disabled={!!busy} onClick={() => void draw(r)} className={`${btn} bg-brand text-white`}>🎁 สุ่มรางวัล</button>}
                {r.prize && <button disabled={!!busy} onClick={() => void claim(r)} className={`${btn} bg-emerald-600 text-white`}>✓ ยืนยันส่งมอบ</button>}
              </div>
            )}
          </div>
        ))}
      </div>

      {svy && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-3" onMouseDown={(e) => { if (e.target === e.currentTarget) setSvy(null); }}>
          <div className="my-4 w-full max-w-lg">
            <div className="mb-2 flex items-center justify-between rounded-xl bg-surface px-4 py-2.5">
              <p className="truncate text-[0.875rem] font-bold">แบบประเมินของ {svy.row.name}</p>
              <button onClick={() => setSvy(null)} aria-label="ปิด" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line hover:bg-page"><Icon name="close" size={16} /></button>
            </div>
            <SurveyForm
              survey={svy.survey}
              submitFn={async (a) => { const r = await post(svy.row, "survey", a); return { ok: r.ok, status: r.status, error: r.error }; }}
              onDone={() => { setSvy(null); void search(q.trim()); }}
            />
          </div>
        </div>
      )}
    </section>
  );
}
