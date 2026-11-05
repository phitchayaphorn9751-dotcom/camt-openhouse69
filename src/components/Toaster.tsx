"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/components/LangProvider";
import PopupCard from "@/components/PopupCard";
import { CONFIRM_EVENT, TOAST_EVENT, type ConfirmDetail, type ToastDetail } from "@/lib/toast";

type Item = { id: number } & (({ type: "notify" } & ToastDetail) | ({ type: "confirm" } & ConfirmDetail));

/** ตัวแสดง pop-up กลางจอของทั้งแอป: คิวทีละใบ (แจ้งผลปิดเองเมื่อสำเร็จ / ยืนยันต้องกดเลือก) */
export default function Toaster() {
  const { t } = useLang();
  const [queue, setQueue] = useState<Item[]>([]);
  const seq = useRef(0);

  useEffect(() => {
    const onNotify = (e: Event) => setQueue((q) => [...q, { id: ++seq.current, type: "notify", ...(e as CustomEvent<ToastDetail>).detail }]);
    const onConfirm = (e: Event) => setQueue((q) => [...q, { id: ++seq.current, type: "confirm", ...(e as CustomEvent<ConfirmDetail>).detail }]);
    window.addEventListener(TOAST_EVENT, onNotify);
    window.addEventListener(CONFIRM_EVENT, onConfirm);
    return () => { window.removeEventListener(TOAST_EVENT, onNotify); window.removeEventListener(CONFIRM_EVENT, onConfirm); };
  }, []);

  const cur = queue[0];
  const close = useCallback((ok = false) => {
    setQueue((q) => {
      const first = q[0];
      if (first?.type === "confirm") first.resolve(ok);
      return q.slice(1);
    });
  }, []);

  if (!cur) return null;
  const key = cur.id;

  if (cur.type === "confirm") {
    return (
      <PopupCard
        key={key} kind={cur.danger ? "warn" : "info"} title={cur.title} text={cur.highlight ? undefined : cur.text} onClose={() => close(false)}
        actions={
          <>
            <button onClick={() => close(false)} style={{ flex: 1, minHeight: 48, borderRadius: 14, border: "1px solid var(--line)", background: "var(--surface)", color: "var(--ink)", fontSize: 16, fontWeight: 700, cursor: "pointer" }}>{t("ยกเลิก")}</button>
            <button onClick={() => close(true)} style={{ flex: 1, minHeight: 48, borderRadius: 14, border: 0, background: cur.danger ? "#dc2626" : "#ff7a00", color: "#fff", fontSize: 16, fontWeight: 700, cursor: "pointer" }}>{cur.okLabel === "ยืนยัน" ? t("ยืนยัน") : cur.okLabel}</button>
          </>
        }
      >
        {cur.highlight && (
          <div style={{ marginTop: 14 }}>
            <p
              style={{
                margin: 0, padding: "12px 14px", borderRadius: 14, fontSize: 22, fontWeight: 800, lineHeight: 1.3, wordBreak: "break-word",
                background: cur.danger ? "rgb(220 38 38 / .1)" : "var(--brand-soft)", color: cur.danger ? "#dc2626" : "var(--brand)", border: `2px solid ${cur.danger ? "#fecaca" : "#fed7aa"}`,
              }}
            >
              {cur.highlight}
            </p>
            {cur.text && <p style={{ margin: "10px 0 0", fontSize: 13.5, lineHeight: 1.5, color: "var(--muted)" }}>{cur.text}</p>}
          </div>
        )}
      </PopupCard>
    );
  }
  return (
    <PopupCard
      key={key} kind={cur.kind} title={cur.title} text={cur.text} onClose={() => close()}
      autoCloseMs={cur.kind === "success" || cur.kind === "info" ? 2600 : undefined}
    />
  );
}
