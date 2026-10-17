"use client";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { notify } from "@/lib/toast";

/**
 * ตั๋วแลกของที่ระลึก: ตั๋วส้มขอบหยักซ้าย-ขวา มีปุ่มแดงกลมด้านขวา
 * เจ้าหน้าที่กดปุ่ม → บันทึกว่ารับแล้ว → ตราประทับกลมเด้งทับกลางตั๋ว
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
  }, [loading, router]);

  return (
    <div className="w-full" style={{ filter: isClaimed ? "drop-shadow(0 8px 18px rgba(120,53,15,.25))" : "drop-shadow(0 12px 26px rgba(120,53,15,.4))" }}>
      <div
        className="reward-card relative text-center"
        style={{
          minHeight: 200, padding: isClaimed ? "26px 138px 24px 12px" : "26px 78px 24px 24px", color: isClaimed ? "#9a3412" : "#fff", transition: "background .4s",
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

        {/* ปุ่มแดงกลมด้านขวา (เจ้าหน้าที่กด) */}
        {!isClaimed && (
          <button
            type="button" onClick={redeem} disabled={loading} aria-label="ประทับตรารับของที่ระลึก (เจ้าหน้าที่กดเท่านั้น)"
            className="reward-btn"
            style={{ position: "absolute", right: 14, top: "50%", marginTop: -29 }}
          >
            {loading ? (
              <span style={{ width: 24, height: 24, borderRadius: 99, border: "3px solid rgba(255,255,255,.4)", borderTopColor: "#fff", animation: "spin .7s linear infinite" }} />
            ) : (
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M7 20h10" /><path d="M5 20v-2.5A1.5 1.5 0 0 1 6.5 16H9l1.2-4.2a3.5 3.5 0 1 1 3.6 0L15 16h2.5a1.5 1.5 0 0 1 1.5 1.5V20" />
              </svg>
            )}
          </button>
        )}

        {/* ตราประทับกลมเด้งทับกลางตั๋ว */}
        {isClaimed && (
          <div
            aria-label="รับรางวัลแล้ว"
            className={stamped ? "stamp-slam" : ""}
            style={{
              position: "absolute", left: "79%", top: "50%", zIndex: 5, transform: "translate(-50%,-50%) rotate(-12deg)", pointerEvents: "none",
              width: 120, height: 120, borderRadius: 999, display: "grid", placeItems: "center", textAlign: "center",
              border: "6px solid rgba(220,38,38,.8)", boxShadow: "inset 0 0 0 4px rgba(255,255,255,.55), inset 0 0 0 6px rgba(220,38,38,.55)",
              color: "rgba(220,38,38,.88)", background: "rgba(255,255,255,.72)", fontWeight: 800, textTransform: "uppercase",
            }}
          >
            <span>
              <span style={{ display: "block", fontSize: 11, letterSpacing: ".3em", lineHeight: 1 }}>★ ★ ★</span>
              <span style={{ display: "block", marginTop: 6, fontSize: 19, lineHeight: 1.1, letterSpacing: ".04em" }}>รับรางวัล<br />แล้ว</span>
              <span style={{ display: "block", marginTop: 6, fontSize: 11, letterSpacing: ".35em", lineHeight: 1 }}>Claimed</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
