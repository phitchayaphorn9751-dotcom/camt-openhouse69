"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import PopupCard from "@/components/PopupCard";
import { CONFIRM_EVENT, TOAST_EVENT, type ConfirmDetail, type ToastDetail } from "@/lib/toast";

type Item = { id: number } & (({ type: "notify" } & ToastDetail) | ({ type: "confirm" } & ConfirmDetail));

/** ตัวแสดง pop-up กลางจอของทั้งแอป: คิวทีละใบ (แจ้งผลปิดเองเมื่อสำเร็จ / ยืนยันต้องกดเลือก) */
export default function Toaster() {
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
        key={key} kind={cur.danger ? "warn" : "info"} title={cur.title} text={cur.text} onClose={() => close(false)}
        actions={
          <>
            <button onClick={() => close(false)} style={{ flex: 1, minHeight: 48, borderRadius: 14, border: "1px solid #e3e8f0", background: "#fff", color: "#1e2a44", fontSize: 16, fontWeight: 700, cursor: "pointer" }}>ยกเลิก</button>
            <button onClick={() => close(true)} style={{ flex: 1, minHeight: 48, borderRadius: 14, border: 0, background: cur.danger ? "#dc2626" : "#f15a24", color: "#fff", fontSize: 16, fontWeight: 700, cursor: "pointer" }}>{cur.okLabel}</button>
          </>
        }
      />
    );
  }
  return (
    <PopupCard
      key={key} kind={cur.kind} title={cur.title} text={cur.text} onClose={() => close()}
      autoCloseMs={cur.kind === "success" || cur.kind === "info" ? 2600 : undefined}
    />
  );
}
