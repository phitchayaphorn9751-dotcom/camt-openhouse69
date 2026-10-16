"use client";
import { useEffect, useState } from "react";
import { TOAST_EVENT, type ToastDetail, type ToastKind } from "@/lib/toast";

type Item = ToastDetail & { id: number };

const STYLE: Record<ToastKind, { bar: string; bg: string; icon: string }> = {
  success: { bar: "#16a34a", bg: "#dcfce7", icon: "✓" },
  error: { bar: "#dc2626", bg: "#fee2e2", icon: "✕" },
  warn: { bar: "#d97706", bg: "#fef3c7", icon: "!" },
  info: { bar: "#2563eb", bg: "#dbeafe", icon: "i" },
};

/** กล่อง pop-up แจ้งเตือนด้านบนจอ หายเองใน ~4 วินาที แตะเพื่อปิด */
export default function Toaster() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let n = 0;
    const on = (e: Event) => {
      const d = (e as CustomEvent<ToastDetail>).detail;
      const id = ++n;
      setItems((cur) => [...cur.slice(-2), { ...d, id }]);
      setTimeout(() => setItems((cur) => cur.filter((x) => x.id !== id)), d.kind === "error" ? 6000 : 4000);
    };
    window.addEventListener(TOAST_EVENT, on);
    return () => window.removeEventListener(TOAST_EVENT, on);
  }, []);

  return (
    <div
      aria-live="polite"
      style={{ position: "fixed", left: 0, right: 0, top: "calc(12px + env(safe-area-inset-top))", zIndex: 100, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "0 12px", pointerEvents: "none" }}
    >
      {items.map((t) => {
        const s = STYLE[t.kind];
        return (
          <button
            key={t.id} type="button" role="alert" onClick={() => setItems((cur) => cur.filter((x) => x.id !== t.id))}
            style={{
              pointerEvents: "auto", width: "100%", maxWidth: 420, display: "flex", alignItems: "center", gap: 12, textAlign: "left",
              padding: "12px 16px", borderRadius: 16, background: "#fff", border: 0, borderLeft: `5px solid ${s.bar}`,
              boxShadow: "0 12px 32px rgba(30,42,68,.25)", animation: "toast-in .22s ease-out", cursor: "pointer", color: "#1e2a44",
            }}
          >
            <span style={{ flex: "none", width: 30, height: 30, borderRadius: 99, background: s.bg, color: s.bar, display: "grid", placeItems: "center", fontWeight: 800, fontSize: 16 }}>{s.icon}</span>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: "block", fontWeight: 700, fontSize: 15, lineHeight: 1.3 }}>{t.title}</span>
              {t.text && <span style={{ display: "block", fontSize: 13, color: "#64708a", marginTop: 2, lineHeight: 1.35 }}>{t.text}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
