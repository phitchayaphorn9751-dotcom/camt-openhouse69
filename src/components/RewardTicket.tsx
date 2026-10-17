"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { notify } from "@/lib/toast";

const HANDLE = 56;

/** แถบ "สไลด์เพื่อรับของรางวัล": ลากปุ่มไปสุดทางขวาจึงจะส่งคำสั่ง */
function SlideToRedeem({ loading, onDone }: { loading: boolean; onDone: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);
  const [drag, setDrag] = useState(false);
  const start = useRef({ px: 0, x: 0 });
  const [maxPx, setMaxPx] = useState(0);
  const measure = () => Math.max(0, (track.current?.clientWidth ?? 0) - HANDLE - 8);

  // โหลดเสร็จ/ผิดพลาดแล้วให้ปุ่มกลับต้นทาง
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (!loading) setX(0); }, [loading]);

  function down(e: React.PointerEvent) {
    if (loading) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    setMaxPx(measure());
    start.current = { px: e.clientX, x };
    setDrag(true);
  }
  function move(e: React.PointerEvent) {
    if (!drag) return;
    setX(Math.min(maxPx, Math.max(0, start.current.x + e.clientX - start.current.px)));
  }
  function up() {
    if (!drag) return;
    setDrag(false);
    if (maxPx && x >= maxPx * 0.88) { setX(maxPx); onDone(); } else setX(0);
  }

  const pct = maxPx ? Math.min(1, x / maxPx) : 0;
  return (
    <div
      ref={track} role="group" aria-label="สไลด์เพื่อรับของรางวัล (เจ้าหน้าที่เป็นผู้ทำเท่านั้น)"
      style={{ position: "relative", height: HANDLE + 8, borderRadius: 99, background: "#fff1e0", border: "2px solid #fbd9a8", overflow: "hidden", userSelect: "none", touchAction: "none" }}
    >
      <div aria-hidden style={{ position: "absolute", inset: 0, width: x + HANDLE + 4, background: "linear-gradient(90deg,#fdba74,#f59e0b)", opacity: .55 + pct * .45 }} />
      <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", paddingLeft: HANDLE, fontSize: 15, fontWeight: 800, color: "#b45309", opacity: 1 - pct * 0.8 }}>
        {loading ? "กำลังบันทึก..." : "สไลด์เพื่อรับของรางวัล  ›››"}
      </span>
      <div
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        style={{
          position: "absolute", top: 4, left: 4 + x, width: HANDLE, height: HANDLE, borderRadius: 99, background: "#fff", display: "grid", placeItems: "center",
          boxShadow: "0 4px 12px rgba(180,83,9,.4)", cursor: "grab", transition: drag ? "none" : "left .25s ease", touchAction: "none",
        }}
      >
        {loading ? (
          <span style={{ width: 24, height: 24, borderRadius: 99, border: "3px solid #fed7aa", borderTopColor: "#f15a24", animation: "spin .7s linear infinite" }} />
        ) : (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#f15a24" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
        )}
      </div>
    </div>
  );
}

/**
 * State 3: ตั๋วแลกของที่ระลึก (ส้มทอง) — ไม่มี QR มีแถบแสงเคลื่อนไหวตลอดเวลา (ภาพแคปหน้าจอจะนิ่ง)
 * เจ้าหน้าที่ดูหน้าจอ แล้วสไลด์ปุ่มบนมือถือผู้ใช้เพื่อรับสิทธิ์ รับแล้วตั๋วเปลี่ยนเป็นขาวดำ
 */
export default function RewardTicket({ name, school, claimedAt }: { name: string; school: string | null; claimedAt: string | null }) {
  const router = useRouter();
  const [localClaim, setLocalClaim] = useState<string | null>(null);
  const claimed = claimedAt ?? localClaim;
  const [loading, setLoading] = useState(false);
  const isClaimed = !!claimed;

  const redeem = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/reward/claim", { method: "POST" });
      const j = await r.json().catch(() => ({}));
      if (r.ok || (r.status === 409 && j.claimedAt)) {
        setLocalClaim(j.claimedAt ?? new Date().toISOString());
        notify("success", "รับของที่ระลึกเรียบร้อย", name);
        router.refresh();
      } else {
        notify("error", "บันทึกการรับของไม่สำเร็จ", j.error || "กรุณาลองใหม่");
      }
    } catch {
      notify("error", "เชื่อมต่อไม่ได้", "ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่");
    }
    setLoading(false);
  }, [name, router]);

  return (
    <div className="ticket w-full" style={{ filter: isClaimed ? "drop-shadow(0 8px 18px rgba(120,53,15,.22))" : "drop-shadow(0 12px 26px rgba(120,53,15,.4))" }}>
      <div className="ticket-top px-6 pb-6 pt-5 text-center" style={{ overflow: "hidden", color: isClaimed ? "#9a3412" : "#fff", background: isClaimed ? "linear-gradient(135deg,#fde68a,#fed7aa)" : "linear-gradient(135deg,#fb923c,#f59e0b)" }}>
        <span aria-hidden style={{ position: "absolute", right: -50, top: -60, width: 170, height: 170, borderRadius: 99, border: "22px solid rgba(255,255,255,.16)" }} />
        <span aria-hidden style={{ position: "absolute", left: -40, bottom: -60, width: 130, height: 130, borderRadius: 99, background: "rgba(255,255,255,.12)" }} />
        {!isClaimed && <span aria-hidden className="reward-sweep" />}
        <div style={{ position: "relative" }}>
          <span className={`mx-auto grid h-16 w-16 place-items-center rounded-full text-[34px] ${isClaimed ? "bg-white/50" : "bg-white/25"}`}>🎁</span>
          <p className={`mt-3 text-[12px] font-bold uppercase tracking-[.25em] ${isClaimed ? "text-orange-900/70" : "text-white/90"}`}>Ticket for reward</p>
          <p className="mt-1 text-[24px] font-extrabold">ตั๋วแลกของที่ระลึก</p>
          <p className="mt-2 text-[17px] font-bold">{name}</p>
          {school && <p className={`text-[13px] ${isClaimed ? "text-orange-900/75" : "text-white/90"}`}>{school}</p>}
        </div>
      </div>
      <div className="ticket-bottom px-5 pb-6 pt-6 text-center">
        {isClaimed ? (
          <div className="relative flex min-h-[150px] flex-col items-center justify-center py-2">
            <div
              className="rounded-lg border-4 px-5 py-2 text-center font-extrabold uppercase tracking-widest"
              style={{ transform: "rotate(-12deg)", borderColor: "rgba(239,68,68,.6)", color: "rgba(239,68,68,.6)", background: "rgba(255,255,255,.6)" }}
            >
              <span className="block text-[26px] leading-none">รับรางวัลแล้ว</span>
              <span className="mt-1 block text-[13px] leading-none tracking-[.35em]">Claimed</span>
            </div>
            <p className="mt-5 text-[14px] font-semibold text-muted">คุณได้รับของที่ระลึกเรียบร้อยแล้ว</p>
          </div>
        ) : (
          <>
            <SlideToRedeem loading={loading} onDone={redeem} />
            <p className="mt-3 text-[14px] font-extrabold text-red-600">ให้เจ้าหน้าที่เป็นผู้กดเท่านั้น</p>
            <p className="mt-0.5 text-[12px] text-muted">แสดงตั๋วนี้ที่จุดแจกของที่ระลึก</p>
          </>
        )}
      </div>
    </div>
  );
}
