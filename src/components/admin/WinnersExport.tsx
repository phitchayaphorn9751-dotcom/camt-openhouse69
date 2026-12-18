"use client";

const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const bkkDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date(iso));
const label = (d: string) => { const [, m, da] = d.split("-").map(Number); return `${da} ${MONTHS[m - 1]}`; };
const btn = "inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-[0.8125rem] font-semibold shadow-sm hover:bg-page";

/** ส่งออกรายชื่อผู้ได้รับรางวัล (CSV เปิดใน Excel ได้): แยกตามวันที่สุ่ม หรือรวมทุกวัน */
export default function WinnersExport({ winners }: { winners: { drawnAt: string }[] }) {
  if (!winners.length) return null;
  const count = new Map<string, number>();
  for (const w of winners) count.set(bkkDay(w.drawnAt), (count.get(bkkDay(w.drawnAt)) ?? 0) + 1);
  const days = [...count.keys()].sort();
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <span className="text-[0.8125rem] font-bold text-muted">ส่งออกรายชื่อ (CSV)</span>
      {days.map((d) => <a key={d} href={`/api/prize/export?day=${d}`} className={btn}>↓ วันที่ {label(d)} <span className="font-normal text-muted">({count.get(d)} คน)</span></a>)}
      <a href="/api/prize/export?day=all" className={btn}>↓ ทุกวัน <span className="font-normal text-muted">({winners.length} คน)</span></a>
    </div>
  );
}
