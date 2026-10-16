import QRCode from "qrcode";
import { rewardPayload } from "@/lib/code";

/** ตั๋วแลกของรางวัล: หัวส้ม + QR (คนละชุดกับตั๋วเข้างาน) + สถานะการแลก */
export default async function RewardTicket({ code, name, redeemedAt }: { code: string; name: string; redeemedAt: string | null }) {
  const qr = await QRCode.toDataURL(rewardPayload(code), { margin: 1, width: 640, errorCorrectionLevel: "M" });
  const at = redeemedAt
    ? new Date(redeemedAt).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" })
    : null;
  return (
    <div className="ticket w-full">
      <div className="ticket-top px-6 pb-6 pt-6 text-center" style={{ background: "linear-gradient(135deg,#f15a24,#f59e0b)", color: "#fff" }}>
        <p className="text-[11px] font-semibold uppercase tracking-[.22em] text-white/85">Reward Ticket</p>
        <p className="mt-1 text-2xl font-extrabold">ตั๋วแลกของรางวัล</p>
        <p className="mt-1 text-[14px] text-white/90">{name}</p>
      </div>
      <div className={`ticket-mid px-6 py-6 text-center ${at ? "opacity-60" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt="QR แลกของรางวัล" className="mx-auto aspect-square w-full max-w-64" />
      </div>
      <div className="ticket-bottom px-6 pb-6 pt-5 text-center">
        {at ? (
          <p className="inline-block rounded-full bg-violet-50 px-4 py-1.5 text-[14px] font-bold text-violet-700">🎁 แลกของรางวัลแล้ว {at} น.</p>
        ) : (
          <p className="text-[14px] font-semibold text-muted">แสดงตั๋วนี้ที่จุดแลกของรางวัล</p>
        )}
      </div>
    </div>
  );
}
