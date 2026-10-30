"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Board } from "@/lib/queue";
import { notify } from "@/lib/toast";

/** ดึงภาพรวมคิวซ้ำทุก ๆ ช่วงเวลา (หยุดเมื่อแท็บซ่อน) + ฟังก์ชันสั่งงาน */
/** รหัสประจำเครื่อง (สุ่มครั้งเดียวเก็บในเครื่อง) ใช้จับจองโต๊ะ */
export function deviceId(): string {
  try {
    let v = localStorage.getItem("oh_device");
    if (!v) { v = crypto.randomUUID(); localStorage.setItem("oh_device", v); }
    return v;
  } catch { return "no-storage-device"; }
}

export function useBoard(every = 3000) {
  const [board, setBoard] = useState<Board | null>(null);
  const [offline, setOffline] = useState(false);
  const busy = useRef(false);
  const router = useRouter();

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/queue/board?device=${deviceId()}`, { cache: "no-store" });
      if (r.status === 401) { router.replace("/login"); return; }
      if (!r.ok) throw new Error();
      setBoard(await r.json()); setOffline(false);
    } catch { setOffline(true); }
  }, [router]);

  useEffect(() => {
    const tick = () => { if (document.visibilityState === "visible") void load(); };
    tick();
    const t = setInterval(tick, every);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, [load, every]);

  const act = useCallback(async (action: string, extra: { id?: string; desk?: string } = {}) => {
    if (busy.current) return false;
    busy.current = true;
    try {
      const r = await fetch("/api/queue/action", { method: "POST", body: JSON.stringify({ action, ...extra, device: deviceId() }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { notify("error", "ทำรายการไม่สำเร็จ", j.error || "เกิดข้อผิดพลาด"); await load(); return false; }
      notify("success", j.message || "สำเร็จ");
      await load();
      return true;
    } finally { busy.current = false; }
  }, [load]);

  return { board, offline, act, reload: load };
}

export function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx(); const o = ctx.createOscillator(); const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.value = 0.08;
    o.start(); o.stop(ctx.currentTime + 0.18);
    navigator.vibrate?.(120);
  } catch { /* อุปกรณ์ไม่รองรับเสียง */ }
}

export const hhmm = (iso: string | null) => iso ? new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" }) : "—";
