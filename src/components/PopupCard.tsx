"use client";
import { useEffect } from "react";
import { useLang } from "@/components/LangProvider";
import type { ToastKind } from "@/lib/toast";

const TONE: Record<ToastKind, { c: string; soft: string; icon: React.ReactNode }> = {
  success: { c: "#16a34a", soft: "rgb(34 197 94 / .16)", icon: <path d="M5 12.5l4.2 4.2L19 7" /> },
  error: { c: "#dc2626", soft: "rgb(220 38 38 / .14)", icon: <path d="M7 7l10 10M17 7L7 17" /> },
  warn: { c: "#d97706", soft: "rgb(217 119 6 / .16)", icon: <path d="M12 7v6.5M12 17.2v.1" /> },
  info: { c: "#2563eb", soft: "rgb(37 99 235 / .14)", icon: <path d="M12 11v6M12 7.2v.1" /> },
};

/** การ์ด pop-up กลางจอ: ฉากมืดเบลอ + ไอคอนวงกลมเคลื่อนไหว + ปุ่มปิด (ใช้ร่วมกันทุกจุดที่ต้องแจ้งผล) */
export default function PopupCard({
  kind, title, text, children, actions, okLabel, autoCloseMs, onClose,
}: {
  kind: ToastKind; title: string; text?: string; children?: React.ReactNode;
  actions?: React.ReactNode; okLabel?: string; autoCloseMs?: number; onClose: () => void;
}) {
  const { t: tr } = useLang();
  const t = TONE[kind];
  useEffect(() => {
    if (!autoCloseMs) return;
    const id = setTimeout(onClose, autoCloseMs);
    return () => clearTimeout(id);
  }, [autoCloseMs, onClose]);

  return (
    <div
      role="alertdialog" aria-modal="true" aria-label={title} onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 100, display: "grid", placeItems: "center", padding: 20, background: "rgba(15,23,42,.55)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)", animation: "pop-fade .18s ease-out" }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ position: "relative", width: "100%", maxWidth: 340, overflow: "hidden", borderRadius: 26, background: "var(--surface)", color: "var(--ink)", padding: "34px 24px 22px", textAlign: "center", boxShadow: "0 28px 70px rgba(15,23,42,.45)", animation: "pop-in .26s cubic-bezier(.2,1.3,.4,1)" }}
      >
        <span aria-hidden style={{ position: "absolute", left: 0, right: 0, top: 0, height: 6, background: t.c }} />
        <span style={{ display: "inline-grid", placeItems: "center", width: 78, height: 78, borderRadius: 99, background: t.soft, boxShadow: `0 0 0 10px ${t.soft}66` }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={t.c} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: 40, strokeDashoffset: 40, animation: "pop-draw .45s .12s ease-out forwards" }}>
            {t.icon}
          </svg>
        </span>
        <h2 style={{ margin: "18px 0 0", fontSize: 21, fontWeight: 800, lineHeight: 1.3 }}>{title}</h2>
        {text && <p style={{ margin: "6px 0 0", fontSize: 14.5, lineHeight: 1.5, color: "var(--muted)", wordBreak: "break-word" }}>{text}</p>}
        {children}
        <div style={{ marginTop: 22, display: "flex", gap: 10 }}>
          {actions ?? (
            <button onClick={onClose} style={{ flex: 1, minHeight: 48, borderRadius: 14, border: 0, background: t.c, color: "#fff", fontSize: 16, fontWeight: 700, cursor: "pointer", boxShadow: `0 8px 18px ${t.c}55` }}>
              {okLabel ?? tr("ตกลง")}
            </button>
          )}
        </div>
        {autoCloseMs ? <span aria-hidden style={{ position: "absolute", left: 0, bottom: 0, height: 4, background: t.c, opacity: .35, animation: `pop-bar ${autoCloseMs}ms linear forwards` }} /> : null}
      </div>
    </div>
  );
}
