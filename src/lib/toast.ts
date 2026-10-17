export type ToastKind = "success" | "error" | "warn" | "info";
export type ToastDetail = { kind: ToastKind; title: string; text?: string };
export type ConfirmDetail = { title: string; text?: string; highlight?: string; okLabel: string; danger: boolean; resolve: (ok: boolean) => void };
export const TOAST_EVENT = "app-toast";
export const CONFIRM_EVENT = "app-confirm";

/** แสดง pop-up กลางจอแจ้งผลการกระทำ (ใช้ได้ทุกหน้าฝั่งไคลเอนต์) */
export function notify(kind: ToastKind, title: string, text?: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<ToastDetail>(TOAST_EVENT, { detail: { kind, title, text } }));
}

/** pop-up ถามยืนยันกลางจอ (แทน confirm ของเบราว์เซอร์) คืน true เมื่อกดยืนยัน */
export function confirmDialog(title: string, text?: string, opts: { okLabel?: string; danger?: boolean; highlight?: string } = {}): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  return new Promise((resolve) => {
    window.dispatchEvent(new CustomEvent<ConfirmDetail>(CONFIRM_EVENT, {
      detail: { title, text, highlight: opts.highlight, okLabel: opts.okLabel ?? "ยืนยัน", danger: opts.danger ?? false, resolve },
    }));
  });
}
