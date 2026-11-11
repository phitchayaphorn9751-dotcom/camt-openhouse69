"use client";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { notify } from "@/lib/toast";

const SPIN_MS = 1800;

/**
 * ตั๋วรางวัล: ตั๋วส้มขอบหยัก มีปุ่มแดงกลมด้านขวา
 * เปิดสุ่มรางวัลอยู่: ผู้ใช้กด "สุ่มรางวัล" → ไอคอนหมุน → เฉลยรางวัลบนตั๋ว → เจ้าหน้าที่กดปุ่มแดงเพื่อฉีกตั๋ว (ตั๋วฉีกครั้งเดียวต่อหน้าคนแจก) → ตราประทับ "รับรางวัลแล้ว"
 * ไม่เปิดสุ่มรางวัล: เจ้าหน้าที่กดปุ่มแดง → ประทับตรารับของที่ระลึกเหมือนเดิม
 */
export default function RewardTicket({ claimedAt, prize, prizesOn, soldOut: soldOutInit }: { claimedAt: string | null; prize: string | null; prizesOn: boolean; soldOut: string | null }) {
  const router = useRouter();
  const { t } = useLang();
  const [localClaim, setLocalClaim] = useState<string | null>(null);
  const [localPrize, setLocalPrize] = useState<string | null>(null);
  const [localSoldOut, setLocalSoldOut] = useState<string | null>(null); // ของหมดตอนกดสุ่ม (ข้อความที่แอดมินกรอก)
  const soldOut = soldOutInit ?? localSoldOut;
  const [spinning, setSpinning] = useState(false);
  const [revealed, setRevealed] = useState(false); // เพิ่งสุ่มได้ในหน้านี้ = เล่นแอนิเมชันเฉลย
  const [tearing, setTearing] = useState(false);
  const [stamped, setStamped] = useState(false);
  const [loading, setLoading] = useState(false);
  const claimed = claimedAt ?? localClaim;
  const isClaimed = !!claimed && !tearing;
  const won = prize ?? localPrize;
  const needDraw = prizesOn && !won && !soldOut;

  const draw = useCallback(async () => {
    if (spinning) return;
    setSpinning(true);
    try {
      const [r] = await Promise.all([fetch("/api/reward/draw", { method: "POST" }), new Promise((res) => setTimeout(res, SPIN_MS))]);
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.prize?.label) { setLocalPrize(j.prize.label); setRevealed(true); navigator.vibrate?.([60, 40, 120]); setTimeout(() => router.refresh(), 600); }
      else if (r.status === 409 && j.soldOut) setLocalSoldOut(j.soldOut);
      else notify("error", t("สุ่มรางวัลไม่สำเร็จ"), j.error ? t(j.error) : t("กรุณาลองใหม่"));
    } catch { notify("error", t("เชื่อมต่อไม่ได้"), t("ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่")); }
    setSpinning(false);
  }, [spinning, router, t]);

  const redeem = useCallback(async () => {
    if (loading) return;
    setLoading(true);
    try {
      const r = await fetch("/api/reward/claim", { method: "POST" });
      const j = await r.json().catch(() => ({}));
      if (r.ok || (r.status === 409 && j.claimedAt)) {
        setLocalClaim(j.claimedAt ?? new Date().toISOString());
        navigator.vibrate?.([40, 30, 90]);
        if (prizesOn) { setTearing(true); setTimeout(() => { setTearing(false); setStamped(true); }, 1150); } else setStamped(true);
        setTimeout(() => router.refresh(), 1600);
      } else {
        notify("error", t("บันทึกการรับของไม่สำเร็จ"), j.error ? t(j.error) : t("กรุณาลองใหม่"));
      }
    } catch {
      notify("error", t("เชื่อมต่อไม่ได้"), t("ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่"));
    }
    setLoading(false);
  }, [loading, router, t, prizesOn]);

  const Spinner = ({ size = 24 }: { size?: number }) => <span style={{ width: size, height: size, borderRadius: 99, border: "3px solid rgba(255,255,255,.4)", borderTopColor: "#fff", animation: "spin .7s linear infinite" }} />;

  /** ตัวตั๋ว (ใช้ซ้ำตอนฉีก เพื่อให้สองซีกหน้าตาเหมือนตั๋วจริง) */
  const card = (opts: { buttons: boolean }) => (
    <div
      className="reward-card relative text-center"
      style={{
        minHeight: 196, padding: "26px 68px 24px", display: "grid", placeItems: "center", color: isClaimed ? "#9a3412" : "#fff", transition: "background .4s",
        background: isClaimed ? "linear-gradient(135deg,#fde68a,#fed7aa)" : "linear-gradient(135deg,#ff9a2e,#ff5500)",
      }}
    >
      <span aria-hidden style={{ position: "absolute", right: -50, top: -60, width: 170, height: 170, borderRadius: 99, border: "22px solid rgba(255,255,255,.18)" }} />
      <span aria-hidden style={{ position: "absolute", left: -40, bottom: -60, width: 130, height: 130, borderRadius: 99, background: "rgba(255,255,255,.14)" }} />
      {!isClaimed && !tearing && !needDraw && !soldOut && <span aria-hidden className="reward-sweep" />}

      <div style={{ position: "relative", width: "100%" }}>
        {won ? (
          <>
            <span className={`mx-auto grid h-14 w-14 place-items-center rounded-full text-[1.875rem] ${isClaimed ? "bg-white/50" : "bg-white/25"} ${revealed ? "prize-pop" : ""}`}>🎁</span>
            <p className={`mt-2 text-[0.8125rem] font-bold uppercase tracking-[.25em] ${isClaimed ? "text-orange-900/70" : "text-white/90"}`}>{t("คุณได้รับ")}</p>
            <p className={`mt-1 break-words text-[1.625rem] font-extrabold leading-tight ${revealed ? "prize-pop" : ""}`}>{won}</p>
            {!isClaimed && <p className="mt-2 text-[0.8125rem] font-semibold text-white/90">{t("แสดงตั๋วนี้ให้เจ้าหน้าที่ แล้วให้เจ้าหน้าที่กดปุ่มแดงเพื่อฉีกตั๋ว")}</p>}
          </>
        ) : soldOut ? (
          <>
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/25 text-[1.875rem]">🎁</span>
            <p className="mt-2 text-[0.8125rem] font-bold uppercase tracking-[.25em] text-white/90">Ticket for reward</p>
            <p className="mt-2 whitespace-pre-line break-words text-[1.0625rem] font-bold leading-snug">{soldOut}</p>
          </>
        ) : needDraw ? (
          <>
            <span className={`mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/25 text-[1.875rem] ${spinning ? "prize-spin" : ""}`}>🎁</span>
            <p className="mt-2 text-[0.8125rem] font-bold uppercase tracking-[.25em] text-white/90">Ticket for reward</p>
            <p className="mt-0.5 text-[1.25rem] font-extrabold leading-tight">{spinning ? t("กำลังสุ่มรางวัล…") : t("สุ่มรับรางวัลของคุณ")}</p>
            {opts.buttons && (
              <button type="button" onClick={draw} disabled={spinning} className="mt-3 rounded-full border-2 border-white bg-white/95 px-7 py-2.5 text-[1.0625rem] font-extrabold text-[#c2410c] shadow-lg active:scale-95 disabled:opacity-80">
                🎲 {t("สุ่มรางวัล")}
              </button>
            )}
          </>
        ) : (
          <>
            <span className={`mx-auto grid h-14 w-14 place-items-center rounded-full text-[1.875rem] ${isClaimed ? "bg-white/50" : "bg-white/25"}`}>🎁</span>
            <p className={`mt-2 text-[0.8125rem] font-bold uppercase tracking-[.25em] ${isClaimed ? "text-orange-900/70" : "text-white/90"}`}>Ticket for reward</p>
            <p className="mt-0.5 text-[1.25rem] font-extrabold leading-tight">{t("ตั๋วแลกของที่ระลึก")}</p>
          </>
        )}
      </div>

      {/* ปุ่มแดงกลมด้านขวา (เจ้าหน้าที่กด): เปิดสุ่มรางวัลอยู่ต้องสุ่มได้รางวัลก่อน */}
      {opts.buttons && !isClaimed && !tearing && !needDraw && !soldOut && (
        <button
          type="button" onClick={redeem} disabled={loading} aria-label={t("เจ้าหน้าที่กดเพื่อฉีกตั๋ว/ประทับตรารับของ (เจ้าหน้าที่กดเท่านั้น)")}
          className="reward-btn"
          style={{ position: "absolute", right: 10, top: "50%", marginTop: -29 }}
        >
          {loading ? <Spinner /> : (
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M7 20h10" /><path d="M5 20v-2.5A1.5 1.5 0 0 1 6.5 16H9l1.2-4.2a3.5 3.5 0 1 1 3.6 0L15 16h2.5a1.5 1.5 0 0 1 1.5 1.5V20" />
            </svg>
          )}
        </button>
      )}

      {/* ตราประทับกลมเด้งทับกลางตั๋ว */}
      {isClaimed && (
        <div
          aria-label={t("รับรางวัลแล้ว")}
          className={stamped ? "stamp-slam" : ""}
          style={{
            position: "absolute", left: "50%", top: "50%", zIndex: 5, transform: "translate(-50%,-50%) rotate(-12deg)", pointerEvents: "none",
            width: 128, height: 128, borderRadius: 999, display: "grid", placeItems: "center", textAlign: "center",
            border: "6px solid rgba(220,38,38,.8)", boxShadow: "inset 0 0 0 4px rgba(255,255,255,.55), inset 0 0 0 6px rgba(220,38,38,.55)",
            color: "rgba(220,38,38,.88)", background: "rgba(255,255,255,.9)", fontWeight: 800, textTransform: "uppercase",
          }}
        >
          <span>
            <span style={{ display: "block", fontSize: 11, letterSpacing: ".3em", lineHeight: 1 }}>★ ★ ★</span>
            <span style={{ display: "block", marginTop: 6, fontSize: 19, lineHeight: 1.1, letterSpacing: ".04em" }}>{t("รับรางวัลแล้ว")}</span>
            <span style={{ display: "block", marginTop: 6, fontSize: 11, letterSpacing: ".35em", lineHeight: 1 }}>Claimed</span>
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="w-full" style={{ filter: isClaimed ? "drop-shadow(0 8px 18px rgba(120,53,15,.25))" : "drop-shadow(0 12px 26px rgba(120,53,15,.4))" }}>
      {tearing ? (
        <div className="tear-wrap" aria-hidden>
          <div style={{ visibility: "hidden" }}>{card({ buttons: false })}</div>
          <div className="tear-half tear-l">{card({ buttons: false })}</div>
          <div className="tear-half tear-r">{card({ buttons: false })}</div>
        </div>
      ) : card({ buttons: true })}
    </div>
  );
}
