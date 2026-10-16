export type ToastKind = "success" | "error" | "warn" | "info";
export type ToastDetail = { kind: ToastKind; title: string; text?: string };
export const TOAST_EVENT = "app-toast";

/** แสดง pop-up แจ้งผลการกระทำ (ใช้ได้ทุกหน้าฝั่งไคลเอนต์) */
export function notify(kind: ToastKind, title: string, text?: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<ToastDetail>(TOAST_EVENT, { detail: { kind, title, text } }));
}
