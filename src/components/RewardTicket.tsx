"use client";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { confirmDialog, notify } from "@/lib/toast";

const NOTCH_Y = 196; // ตำแหน่งรอยเว้ากึ่งกลางตั๋ว (px จากขอบบน)

/**
 * ตั๋วแลกของที่ระลึก: ตั๋วแนวตั้งยาวแบบบัตร มีรอยหยักซ้าย-ขวาและรอยเว้ากลางตั๋ว
 * เจ้าหน้าที่กดปุ่ม "ตราประทับ" บนมือถือผู้ใช้ → บันทึกว่ารับแล้ว → ตราประทับเด้งทับกลางตั๋ว
 */
export default function RewardTicket({ name, school, claimedAt }: { name: string; school: string | null; claimedAt: string | null }) {
  const router = useRouter();
  const [localClaim, setLocalClaim] = useState<string | null>(null);
  const [stamped, setStamped] = useState(false); // เพิ่งประทับในหน้านี้ = เล่นแอนิเมชันตราประทับ
  const [loading, setLoading] = useState(false);
  const claimed = claimedAt ?? localClaim;
  const isClaimed = !!claimed;

  const redeem = useCallback(async () => {
    if (loading) return;
    const ok = await confirmDialog("ประทับตรารับของที่ระลึก?", "เฉพาะเจ้าหน้าที่เท่านั้น ประทับแล้วยกเลิกเองไม่ได้", { okLabel: "ประทับตรา", highlight: name });
    if (!ok) return;
    setLoading(true);
    try {
      const r = await fetch("/api/reward/claim", { method: "POST" });
      const j = await r.json().catch(() => ({}));
      if (r.ok || (r.status === 409 && j.claimedAt)) {
        setStamped(true);
        setLocalClaim(j.claimedAt ?? new Date().toISOString());
        navigator.vibrate?.([40, 30, 90]);
        setTimeout(() => router.refresh(), 1200);
      } else {
        notify("error", "บันทึกการรับของไม่สำเร็จ", j.error || "กรุณาลองใหม่");
      }
    } catch {
      notify("error", "เชื่อมต่อไม่ได้", "ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่");
    }
    setLoading(false);
  }, [loading, name, router]);

  return (
    <div className="w-full" style={{ filter: isClaimed ? "drop-shadow(0 8px 18px rgba(120,53,15,.25))" : "drop-shadow(0 12px 26px rgba(120,53,15,.4))" }}>
      <div className="reward-card relative bg-white" style={{ minHeight: 520, ["--notch-y" as string]: `${NOTCH_Y}px` }}>
        {/* หัวตั๋ว */}
        <div
          className="relative overflow-hidden px-6 text-center"
          style={{
            height: NOTCH_Y, paddingTop: 22, color: isClaimed ? "#9a3412" : "#fff",
            background: isClaimed ? "linear-gradient(135deg,#fde68a,#fed7aa)" : "linear-gradient(135deg,#fb923c,#f59e0b)",
          }}
        >
          <span aria-hidden style={{ position: "absolute", right: -50, top: -60, width: 170, height: 170, borderRadius: 99, border: "22px solid rgba(255,255,255,.18)" }} />
          <span aria-hidden style={{ position: "absolute", left: -40, bottom: -60, width: 130, height: 130, borderRadius: 99, background: "rgba(255,255,255,.14)" }} />
          {!isClaimed && <span aria-hidden className="reward-sweep" />}
          <div style={{ position: "relative" }}>
            <span className={`mx-auto grid h-14 w-14 place-items-center rounded-full text-[30px] ${isClaimed ? "bg-white/50" : "bg-white/25"}`}>🎁</span>
            <p className={`mt-2 text-[11px] font-bold uppercase tracking-[.25em] ${isClaimed ? "text-orange-900/70" : "text-white/90"}`}>Ticket for reward</p>
            <p className="mt-0.5 text-[22px] font-extrabold leading-tight">ตั๋วแลกของที่ระลึก</p>
            <p className="mt-1.5 text-[16px] font-bold leading-snug">{name}</p>
            {school && <p className={`text-[12px] ${isClaimed ? "text-orange-900/75" : "text-white/90"}`}>{school}</p>}
          </div>
        </div>
        <div aria-hidden style={{ position: "absolute", top: NOTCH_Y, left: 24, right: 24, borderTop: "2px dashed #e5e7eb" }} />

        {/* ส่วนล่าง */}
        <div className="px-6 pb-7 pt-8 text-center">
          <p className="text-[11px] font-bold uppercase tracking-[.3em] text-slate-400">CAMT Nextopia 2026</p>
          {isClaimed ? (
            <div style={{ paddingTop: 150 }}>
              <p className="text-[15px] font-semibold text-muted">คุณได้รับของที่ระลึกเรียบร้อยแล้ว</p>
            </div>
          ) : (
            <>
              <button
                type="button" onClick={redeem} disabled={loading} aria-label="ประทับตรารับของที่ระลึก (เจ้าหน้าที่กดเท่านั้น)"
                className="stamp-btn mx-auto mt-6 grid h-36 w-36 place-items-center rounded-full active:scale-95"
              >
                {loading ? (
                  <span style={{ width: 34, height: 34, borderRadius: 99, border: "4px solid #fecaca", borderTopColor: "#ef4444", animation: "spin .7s linear infinite" }} />
                ) : (
                  <span className="leading-tight">
                    <span className="block text-[11px] font-bold tracking-[.3em]">★ ★ ★</span>
                    <span className="mt-1 block text-[21px] font-extrabold">ประทับตรา</span>
                    <span className="block text-[15px] font-extrabold">รับรางวัล</span>
                  </span>
                )}
              </button>
              <p className="mt-5 text-[15px] font-extrabold text-red-600">ให้เจ้าหน้าที่เป็นผู้กดเท่านั้น</p>
              <p className="mt-1 text-[12px] text-muted">แสดงตั๋วนี้ที่จุดแจกของที่ระลึก</p>
            </>
          )}
        </div>

        {/* ตราประทับเด้งทับกลางตั๋ว */}
        {isClaimed && (
          <div
            aria-label="รับรางวัลแล้ว"
            className={stamped ? "stamp-slam" : ""}
            style={{
              position: "absolute", left: "50%", top: "62%", zIndex: 5, transform: "translate(-50%,-50%) rotate(-12deg)", pointerEvents: "none",
              padding: "8px 22px", borderRadius: 12, border: "5px solid rgba(220,38,38,.78)", color: "rgba(220,38,38,.82)", background: "rgba(255,255,255,.55)",
              textAlign: "center", fontWeight: 800, textTransform: "uppercase", letterSpacing: ".12em", whiteSpace: "nowrap",
            }}
          >
            <span style={{ display: "block", fontSize: 30, lineHeight: 1.1 }}>รับรางวัลแล้ว</span>
            <span style={{ display: "block", marginTop: 4, fontSize: 14, letterSpacing: ".4em", lineHeight: 1 }}>Claimed</span>
          </div>
        )}
      </div>
    </div>
  );
}
