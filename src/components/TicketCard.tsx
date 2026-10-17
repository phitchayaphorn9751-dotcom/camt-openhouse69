import QRCode from "qrcode";
import Link from "next/link";
import { qrPayload } from "@/lib/code";

const BRACKET = { position: "absolute", width: 26, height: 26, borderColor: "#f97316", borderStyle: "solid", borderWidth: 0 } as const;

/** บัตรเข้างานสไตล์ Boarding Pass 2 ส่วน: หัวตั๋วสีเข้ม (สถานะ/ชื่อ) → รอยฉีก → ส่วนสีขาวสำหรับสแกน QR + รหัส */
export default async function TicketCard({
  code, name, school, slot, checkedInAt, cta,
}: { code: string; name: string; school: string | null; slot?: string | null; checkedInAt: string | null; cta?: { href: string; text: string } }) {
  // เช็คอินแล้ว QR ไม่ต้องใช้อีก (สแกนซ้ำไม่ได้) จึงไม่สร้างภาพ QR
  const qr = checkedInAt ? "" : await QRCode.toDataURL(qrPayload(code), { margin: 1, width: 640, errorCorrectionLevel: "M" });
  const at = checkedInAt
    ? new Date(checkedInAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" })
    : null;
  const dot = at ? "#22c55e" : "#f59e0b";
  const k = at ? "ok" : "wait";
  return (
    <div className="ticket w-full">
      <div className="ticket-top px-6 pb-7 pt-5 text-center">
        <span
          className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12px] font-semibold"
          style={{ background: `var(--pp-pill-${k}-bg)`, border: `1px solid var(--pp-pill-${k}-line)`, color: `var(--pp-pill-${k}-text)` }}
        >
          <span style={{ width: 8, height: 8, borderRadius: 99, background: dot, animation: at ? undefined : "ping-soft 1.2s ease-in-out infinite", boxShadow: `0 0 8px ${dot}` }} />
          {at ? "เช็คอินแล้ว" : "รอสแกนเช็คอิน"}
        </span>
        <p className="mt-4 text-[12px] font-bold uppercase tracking-[.2em]" style={{ color: "var(--pp-nav-on-text)" }}>CAMT Nextopia</p>
        <p className="mt-2 text-2xl font-bold leading-tight" style={{ color: "var(--pp-text)" }}>{name}</p>
        {school && <p className="pp-muted mt-1 text-[14px]">{school}</p>}
        {slot && (
          <p className="mt-3 inline-block rounded-lg px-3 py-1.5 text-[13px] font-semibold" style={{ background: "var(--pp-chip-bg)", border: "1px solid var(--pp-chip-line)", color: "var(--pp-chip-text)" }}>
            รอบเยี่ยมชม {slot}
          </p>
        )}
      </div>
      {at ? (
        <div className="ticket-bottom px-6 pb-6 pt-7 text-center">
          <div className="rounded-2xl border border-green-200 bg-green-50 px-4 py-5">
            <p className="text-[34px] leading-none">✅</p>
            <p className="mt-2 text-[20px] font-extrabold text-green-700">เช็คอินสำเร็จแล้ว</p>
            <p className="mt-1 text-[14px] font-semibold text-green-700/80">เวลา {at} น.</p>
          </div>
          {cta && <Link href={cta.href} className="btn mt-4 w-full" style={{ minHeight: 56, fontSize: 17 }}>👉 {cta.text}</Link>}
          <p className="mx-auto mt-4 inline-block rounded-lg bg-slate-100 px-3 py-1 font-mono text-[13px] font-bold tracking-[.25em] text-slate-700">{code}</p>
        </div>
      ) : (
        <div className="ticket-bottom px-6 pb-6 pt-7 text-center">
          <div className="relative mx-auto w-full max-w-64 p-3">
            <span style={{ ...BRACKET, top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 8 }} />
            <span style={{ ...BRACKET, top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 8 }} />
            <span style={{ ...BRACKET, bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 8 }} />
            <span style={{ ...BRACKET, bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 8 }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={`QR ${code}`} className="mx-auto block aspect-square w-full" />
          </div>
          <p className="mx-auto mt-5 inline-block rounded-xl bg-slate-100 px-5 py-2 font-mono text-xl font-bold tracking-[.3em] text-slate-900">{code}</p>
        </div>
      )}
    </div>
  );
}
