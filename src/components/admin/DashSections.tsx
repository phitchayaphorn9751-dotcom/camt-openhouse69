import type { ReactNode } from "react";
import type { Bar, DashDetail } from "@/lib/dash-detail";
import type { DashboardStats } from "@/lib/stats";

const n = (v: number) => v.toLocaleString("th-TH");
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const MON = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const dayText = (d: string) => { const [, m, da] = d.split("-").map(Number); return m ? `${da} ${MON[m - 1]}` : d; };

export const SECTIONS = [
  { id: "reg", label: "ผู้ลงทะเบียนและเข้าร่วม" },
  { id: "portfolio", label: "ปรึกษา Portfolio" },
  { id: "survey", label: "แบบประเมิน" },
  { id: "prize", label: "รางวัล" },
];

export function SectionNav() {
  return (
    <nav className="sticky top-0 z-10 -mx-1 flex gap-2 overflow-x-auto bg-page/90 px-1 py-2 backdrop-blur" aria-label="ไปยังหัวข้อ">
      {SECTIONS.map((s, i) => <a key={s.id} href={`#${s.id}`} className="shrink-0 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[0.8125rem] font-bold hover:border-brand hover:text-brand">{i + 1}. {s.label}</a>)}
    </nav>
  );
}

export function Section({ id, no, title, sub, children }: { id: string; no: number; title: string; sub?: string; children: ReactNode }) {
  return (
    <section id={id} className="card scroll-mt-14 space-y-4 p-4 md:p-5">
      <div>
        <h2 className="text-[1.0625rem] font-extrabold md:text-xl"><span className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand-gradient text-[0.875rem] text-white">{no}</span>{title}</h2>
        {sub && <p className="mt-1 text-[0.8125rem] text-muted">{sub}</p>}
      </div>
      {children}
    </section>
  );
}

function Tile({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface-2 p-3.5">
      <p className="text-[0.8125rem] font-semibold text-muted">{label}</p>
      <p className="mt-1 text-[1.75rem] font-extrabold leading-none tabular-nums" style={color ? { color } : undefined}>{value}</p>
      {sub && <p className="mt-1.5 text-[0.75rem] leading-snug text-muted">{sub}</p>}
    </div>
  );
}
const Tiles = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">{children}</div>;

function Bars({ title, rows, color = "#ff7a00", note }: { title: string; rows: Bar[]; color?: string; note?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <div>
      <h3 className="mb-2 text-[0.9375rem] font-extrabold">{title}</h3>
      {rows.length === 0 ? <p className="text-[0.8125rem] text-muted">ยังไม่มีข้อมูล</p> : (
        <ul className="space-y-1.5">
          {rows.map((r) => (
            <li key={r.label} className="grid grid-cols-[8.5rem_1fr_2.75rem] items-center gap-2 text-[0.8125rem] sm:grid-cols-[10rem_1fr_3rem]">
              <span className="truncate">{r.label}</span>
              <span className="h-2 overflow-hidden rounded-full bg-line"><i className="block h-full rounded-full" style={{ width: `${Math.max(2, (r.n / max) * 100)}%`, background: color }} /></span>
              <b className="text-right tabular-nums">{n(r.n)}</b>
            </li>
          ))}
        </ul>
      )}
      {note && <p className="mt-1.5 text-[0.75rem] text-muted">{note}</p>}
    </div>
  );
}

function Table({ head, rows, total }: { head: string[]; rows: ReactNode[][]; total?: ReactNode[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[22rem] border-collapse text-[0.875rem]">
        <thead><tr className="bg-surface-2 text-[0.8125rem] text-muted">{head.map((h, i) => <th key={h} className={`px-3 py-2 font-bold ${i ? "text-right" : "text-left"}`}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => <tr key={i} className="border-t border-line">{r.map((c, j) => <td key={j} className={`px-3 py-2 ${j ? "text-right tabular-nums" : ""}`}>{c}</td>)}</tr>)}
          {total && <tr className="border-t border-line bg-orange-50/60 font-extrabold">{total.map((c, j) => <td key={j} className={`px-3 py-2 ${j ? "text-right tabular-nums" : ""}`}>{c}</td>)}</tr>}
        </tbody>
      </table>
    </div>
  );
}

/** 1. ผู้ลงทะเบียนและเข้าร่วม */
export function RegistrationSection({ s, d }: { s: DashboardStats; d: DashDetail }) {
  const advance = Math.max(s.registered - s.walkin, 0);
  const days = Object.keys(d.hours).sort();
  return (
    <Section id="reg" no={1} title="ผู้ลงทะเบียนและเข้าร่วม" sub="ลงทะเบียนล่วงหน้าและ Walk-in เทียบกับผู้ที่เช็คอินเข้างานจริง">
      <Tiles>
        <Tile label="ลงทะเบียนทั้งหมด" value={n(s.registered)} sub={`ล่วงหน้า ${n(advance)} · Walk-in ${n(s.walkin)}`} color="#0284c7" />
        <Tile label="เช็คอินเข้างาน" value={n(s.checkedIn)} sub={`${pct(s.checkedIn, s.registered)}% ของผู้ลงทะเบียน`} color="#059669" />
        <Tile label="ไม่ได้มา" value={n(Math.max(s.registered - s.checkedIn, 0))} sub="ลงทะเบียนแล้วยังไม่เช็คอิน" />
        <Tile label="ผู้ลงทะเบียนในกลุ่มพิเศษ" value={n(s.groups.reduce((a, g) => a + g.members, 0))} sub={s.groups.map((g) => `${g.label} ${n(g.members)}`).join(" · ") || "ยังไม่มีกลุ่ม"} />
      </Tiles>
      <div className="grid gap-5 lg:grid-cols-2">
        <Bars title="รอบเวลาเยี่ยมชมที่เลือก" rows={d.slots} note="นับเฉพาะผู้ที่ระบุรอบเวลาไว้ตอนลงทะเบียน" />
        <Bars title="ระดับชั้น" rows={d.levels} color="#8b5cf6" />
        <Bars title="จังหวัด (10 อันดับแรก)" rows={d.provinces} color="#10b981" />
        <Bars title="โรงเรียนที่ลงทะเบียนมากที่สุด" rows={d.schools} color="#0ea5e9" note="รวมชื่อที่เขียนต่างกัน เช่น “ยุพราชวิทยาลัย” กับ “โรงเรียนยุพราชวิทยาลัย”" />
        {days.map((day, i) => <Bars key={day} title={`เช็คอินรายชั่วโมง · ${dayText(day)} (${n(d.hours[day].reduce((a, b) => a + b.n, 0))} คน)`} rows={d.hours[day]} color={i ? "#ff7a00" : "#10b981"} />)}
      </div>
    </Section>
  );
}

const GROUPS: { k: "issued" | "done" | "cancelled"; label: string; tint: string }[] = [
  { k: "issued", label: "บัตรคิวที่ออก", tint: "bg-sky-50 text-sky-800" },
  { k: "done", label: "ปรึกษาจริง", tint: "bg-emerald-50 text-emerald-800" },
  { k: "cancelled", label: "ยกเลิกคิว", tint: "bg-red-50 text-red-700" },
];

/** 2. ปรึกษา Portfolio */
export function PortfolioSection({ s, d }: { s: DashboardStats; d: DashDetail }) {
  const q = d.queue;
  const issued = s.queue.issued;
  return (
    <Section id="portfolio" no={2} title="ปรึกษา Portfolio (Portfolio Clinic)" sub="บัตรคิวที่ออก การปรึกษาจริง และการยกเลิก แยกตามสาขา">
      <Tiles>
        <Tile label="บัตรคิวที่ออก" value={n(issued)} sub={q.days.map((k) => `${dayText(k)} ${n(q.dayTotals[k].issued)}`).join(" · ")} />
        <Tile label="ปรึกษาจริง" value={n(s.queue.done)} sub={`${q.days.map((k) => `${dayText(k)} ${n(q.dayTotals[k].done)}`).join(" · ")} · ${pct(s.queue.done, issued)}% ของบัตรคิว`} color="#059669" />
        <Tile label="ยกเลิกคิว" value={n(s.queue.cancelled)} sub={`${q.days.map((k) => `${dayText(k)} ${n(q.dayTotals[k].cancelled)}`).join(" · ")}${s.queue.active ? ` · ค้างรอเรียก ${n(s.queue.active)} ใบ` : ""}`} color="#b91c1c" />
        <Tile label="เวลาปรึกษาเฉลี่ย" value={q.avgMin == null ? "—" : `${q.avgMin.toFixed(1)} นาที`} sub={`เกิน 10 นาที ${n(q.overTen)} จาก ${n(q.done)} คิว`} />
      </Tiles>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[30rem] border-collapse text-[0.875rem]">
          <thead>
            <tr className="bg-surface-2 text-[0.8125rem] text-muted">
              <th rowSpan={2} className="px-3 py-2 text-left align-bottom font-bold">สาขา</th>
              {GROUPS.map((g) => <th key={g.k} colSpan={q.days.length} className={`border-l-2 border-line px-3 py-1.5 text-center font-extrabold ${g.tint}`}>{g.label}</th>)}
            </tr>
            <tr className="bg-surface-2 text-[0.8125rem] text-muted">
              {GROUPS.flatMap((g) => q.days.map((d, i) => <th key={g.k + d} className={`${i === 0 ? "border-l-2" : "border-l"} border-line px-3 py-1.5 text-right font-semibold`}>{dayText(d)}</th>))}
            </tr>
          </thead>
          <tbody>
            {q.branches.map((b) => (
              <tr key={b.id} className="border-t border-line">
                <td className="px-3 py-2"><b>{b.id}</b> <span className="text-[0.75rem] text-muted">{b.name}</span></td>
                {GROUPS.flatMap((g) => q.days.map((d, i) => <td key={g.k + d} className={`${i === 0 ? "border-l-2" : "border-l"} border-line px-3 py-2 text-right tabular-nums`}>{n(b.byDay[d][g.k])}</td>))}
              </tr>
            ))}
            <tr className="border-t border-line bg-orange-50/60 font-extrabold">
              <td className="px-3 py-2">รวม</td>
              {GROUPS.flatMap((g) => q.days.map((d, i) => <td key={g.k + d} className={`${i === 0 ? "border-l-2" : "border-l"} border-line px-3 py-2 text-right tabular-nums`}>{n(q.dayTotals[d][g.k])}</td>))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-[0.75rem] text-muted">นับเป็นบัตรคิว ไม่ใช่จำนวนคนไม่ซ้ำ · ยกเลิกคิว รวมคิวที่น้องยกเลิกเองและคิวที่เรียกแล้วแต่ไม่ไปที่โต๊ะ</p>
    </Section>
  );
}

/** 4. รางวัล */
export function PrizeSection({ s, d }: { s: DashboardStats; d: DashDetail }) {
  const p = d.prizes;
  return (
    <Section id="prize" no={4} title="รางวัล" sub="การสุ่มรางวัล การส่งมอบ และของคงเหลือ">
      <Tiles>
        <Tile label="สุ่มรางวัลแล้ว" value={n(s.prizes.drawn)} sub="จำนวนครั้งที่สุ่มได้" color="#d97706" />
        <Tile label="รับของแล้ว" value={n(s.rewardClaimed)} sub={`${pct(s.rewardClaimed, s.prizes.drawn)}% ของที่สุ่มได้`} color="#059669" />
        <Tile label="ของคงเหลือ" value={s.prizes.left == null ? "—" : n(s.prizes.left)} sub="เฉพาะรางวัลที่เปิดใช้" />
        <Tile label="รางวัลที่หมดแล้ว" value={n(p.soldOut)} sub={`จาก ${n(p.items.length)} รายการ`} />
      </Tiles>
      <Table head={["วันที่", "จำนวนของทั้งหมด", "สุ่มไปแล้ว", "คงเหลือ"]}
        rows={p.days.map((x) => [dayText(x.day), n(x.stock), n(x.won), n(Math.max(x.stock - x.won, 0))])} />
      <details className="rounded-xl border border-line">
        <summary className="cursor-pointer list-none px-3 py-2 text-[0.8125rem] font-bold text-brand marker:hidden">ดูรายการของรางวัลทั้งหมด ({n(p.items.length)} รายการ) ▾</summary>
        <div className="border-t border-line p-2">
          <Table head={["ของรางวัล", "วัน", "สต็อก", "สุ่มแล้ว", "เหลือ"]} rows={p.items.map((x) => [x.label, x.day ? dayText(x.day) : "ทุกวัน", x.stock == null ? "ไม่จำกัด" : n(x.stock), n(x.won), x.left == null ? "—" : n(x.left)])} />
        </div>
      </details>
    </Section>
  );
}
