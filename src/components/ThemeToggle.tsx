"use client";
import { useEffect, useState } from "react";

/** สลับธีมสว่าง/มืดของแอปผู้เข้าร่วม (จำค่าไว้ในเครื่อง) */
export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDark(document.documentElement.dataset.ppTheme === "dark");
  }, []);

  function toggle() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.ppTheme = next;
    try { localStorage.setItem("pp-theme", next); } catch {}
    setDark(!dark);
  }

  return (
    <button
      onClick={toggle} aria-label={dark ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด"}
      style={{ width: 40, height: 40, borderRadius: 99, display: "grid", placeItems: "center", background: "var(--pp-avatar-bg)", border: "1px solid var(--pp-avatar-line)", color: "var(--pp-avatar-text)", cursor: "pointer" }}
    >
      {dark ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" /></svg>
      )}
    </button>
  );
}
