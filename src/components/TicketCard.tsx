import Link from "next/link";
import QRCode from "qrcode";
import { findAsset } from "@/lib/assets";
import { qrPayload } from "@/lib/code";

const BRACKET = { position: "absolute", width: 22, height: 22, borderColor: "#f15a24", borderStyle: "solid", borderWidth: 0 } as const;

/** ตั๋วใบเดียว: หัวตั๋วใช้ภาพแบนเนอร์เป็นพื้น (ชื่อ/โรงเรียน/สถานะ) → รอยฉีก → ส่วนสีขาวสำหรับสแกน QR + รหัส */
export default async function TicketCard({
  code, name, school, slot, checkedInAt, cta,
}: { code: string; name: string; school: string | null; slot?: string | null; checkedInAt: string | null; cta?: { href: string; text: string } }) {
  // เช็คอินแล้ว QR ไม่ต้องใช้อีก (สแกนซ้ำไม่ได้) จึงไม่สร้างภาพ QR
  const qr = checkedInAt ? "" : await QRCode.toDataURL(qrPayload(code), { margin: 1, width: 560, errorCorrectionLevel: "M" });
  const banner = findAsset("banner");
  const at = checkedInAt
    ? new Date(checkedInAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" })
    : null;
  const dot = at ? "#22c55e" : "#f59e0b";
  const k = at ? "ok" : "wait";
  return (
    <div className="ticket w-full">
      <div className="ticket-top" style={{ position: "relative", overflow: "hidden", background: "#0B1228", color: "#fff", minHeight: 168 }}>
        {banner && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={banner} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />
        )}
        <div aria-hidden style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, #0B1228 0%, rgba(11,18,40,.82) 38%, rgba(11,18,40,0) 100%)" }} />
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold"
          style={{ position: "absolute", top: 12, right: 12, background: `var(--pp-pill-${k}-bg)`, border: `1px solid var(--pp-pill-${k}-line)`, color: `var(--pp-pill-${k}-text)` }}
        >
          <span style={{ width: 8, height: 8, borderRadius: 99, background: dot, animation: at ? undefined : "ping-soft 1.2s ease-in-out infinite" }} />
          {at ? "เช็คอินแล้ว" : "รอสแกนเช็คอิน"}
        </span>
        <div style={{ position: "relative", padding: "112px 20px 18px" }}>
          <p className="text-xl font-bold leading-tight">{name}</p>
          {school && <p className="mt-0.5 text-xs" style={{ color: "#cbd5e1" }}>{school}</p>}
          {slot && <p className="mt-1 text-xs font-semibold" style={{ color: "#fdba74" }}>รอบเยี่ยมชม {slot}</p>}
        </div>
      </div>
      {at ? (
        <div className="ticket-bottom px-5 pb-5 pt-5 text-center">
          <div className="rounded-2xl border border-green-200 bg-green-50 px-4 py-3.5">
            <p className="text-[26px] leading-none">✅</p>
            <p className="mt-1.5 text-[18px] font-extrabold text-green-700">เช็คอินสำเร็จแล้ว</p>
            <p className="text-[13px] font-semibold text-green-700/80">เวลา {at} น.</p>
          </div>
          {cta && <Link href={cta.href} className="btn mt-3 w-full" style={{ minHeight: 52, fontSize: 16 }}>👉 {cta.text}</Link>}
          <p className="mx-auto mt-3 inline-block rounded-lg bg-slate-100 px-3 py-1 font-mono text-[13px] font-bold tracking-[.25em] text-slate-700">{code}</p>
        </div>
      ) : (
        <div className="ticket-bottom px-5 pb-4 pt-5 text-center">
          <div className="relative mx-auto h-48 w-48 p-2.5">
            <span style={{ ...BRACKET, top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 8 }} />
            <span style={{ ...BRACKET, top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 8 }} />
            <span style={{ ...BRACKET, bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 8 }} />
            <span style={{ ...BRACKET, bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 8 }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={`QR ${code}`} className="block h-full w-full" />
          </div>
          <p className="mx-auto mt-3 inline-block rounded-xl bg-slate-100 px-4 py-1.5 font-mono text-lg font-bold tracking-[.28em] text-slate-900">{code}</p>
        </div>
      )}
    </div>
  );
}
