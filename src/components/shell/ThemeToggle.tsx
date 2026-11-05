"use client";
import { useSyncExternalStore } from "react";
import { useLang } from "@/components/LangProvider";

const KEY = "oh_theme";
const subscribe = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
};
const read = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/** ปุ่มพระจันทร์/ดวงอาทิตย์สลับโหมดสว่าง-มืด (จำค่าไว้ในเครื่อง เริ่มต้นเป็นโหมดมืด) */
export default function ThemeToggle() {
  const { t } = useLang();
  const theme = useSyncExternalStore(subscribe, read, () => "dark");
  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(KEY, next); } catch { /* ไม่มี storage */ }
  }
  return (
    <button
      type="button" onClick={toggle} aria-label={theme === "dark" ? t("สลับเป็นโหมดสว่าง") : t("สลับเป็นโหมดมืด")} title={theme === "dark" ? t("โหมดสว่าง") : t("โหมดมืด")}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-surface-2 text-ink transition-colors hover:text-brand"
    >
      {theme === "dark" ? (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      ) : (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
      )}
    </button>
  );
}
