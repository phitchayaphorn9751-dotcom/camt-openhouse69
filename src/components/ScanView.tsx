"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { notify } from "@/lib/toast";

const REGION = "participant-scan-region";

/** แปลงข้อความใน QR เป็นปลายทางภายในเว็บ: ลิงก์รับคิว (/q/...) หรือแบบประเมิน (/survey) อย่างอื่นถือว่าใช้ไม่ได้ */
function destination(text: string): string | null {
  const t = text.trim();
  let path = t;
  try { if (/^https?:\/\//i.test(t)) { const u = new URL(t); path = u.pathname + u.search; } } catch { return null; }
  if (/^\/q\/[\w.-]{3,80}$/.test(path)) return path;
  if (/^\/survey\/?(\?.*)?$/.test(path)) return "/survey";
  return null;
}

/**
 * หน้าสแกนของผู้เข้าร่วม: กล้องเปิดเป็นหน้าต่างเด้งกลางจอแบบเดียวกับจุดเช็คอินของ CAMT Digital Contest
 * (ฉากดำ การ์ดโค้ง แถบสถานะ "กำลังสแกน..." กรอบมุมสีส้ม เส้นสแกนวิ่ง) สแกน QR รับคิวหรือ QR แบบประเมินได้
 */
export default function ScanView() {
  const router = useRouter();
  const { t } = useLang();
  const [camOpen, setCamOpen] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [camErr, setCamErr] = useState("");
  const scanner = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const handled = useRef(false);

  const stopCamera = useCallback(async () => {
    const sc = scanner.current; scanner.current = null;
    if (sc) { try { await sc.stop(); sc.clear(); } catch { /* ปิดไปแล้ว */ } }
    setScanning(false); setCamOpen(false);
  }, []);

  useEffect(() => {
    if (!camOpen) return;
    let cancelled = false;
    handled.current = false;
    async function start() {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setCamErr(t("เบราว์เซอร์นี้เปิดกล้องไม่ได้ (ต้องเข้าเว็บผ่าน https) ลองใช้แอปกล้องของมือถือสแกน QR แทน"));
        return;
      }
      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats: F } = await import("html5-qrcode");
        if (cancelled) return;
        const sc = new Html5Qrcode(REGION, { verbose: false, formatsToSupport: [F.QR_CODE] });
        scanner.current = sc;
        const onDecoded = (text: string) => {
          if (handled.current) return;
          const to = destination(text);
          if (!to) { notify("warn", t("QR นี้ใช้ไม่ได้"), t("กรุณาสแกน QR รับคิวหรือ QR แบบประเมินที่ติดไว้ในงาน")); return; }
          handled.current = true;
          navigator.vibrate?.(60);
          void stopCamera().finally(() => router.push(to));
        };
        const qrbox = (vw: number) => { const w = Math.floor(Math.min(vw, 300) * 0.8); return { width: w, height: w }; };
        try {
          await sc.start({ facingMode: "environment" }, { fps: 10, qrbox, aspectRatio: 1.33 }, onDecoded, () => {});
        } catch (e1) {
          if (/NotAllowed|Permission/i.test(`${e1}`)) throw e1;
          // เครื่องบางรุ่นไม่รับเงื่อนไขกล้องหลัง/สัดส่วนภาพ: เลือกกล้องจากรายชื่อแทน
          const cams = await Html5Qrcode.getCameras();
          if (!cams.length) throw e1;
          const back = cams.find((c) => /back|rear|environment|หลัง/i.test(c.label)) ?? cams[cams.length - 1];
          await sc.start(back.id, { fps: 10, qrbox }, onDecoded, () => {});
        }
        if (cancelled) { void stopCamera(); return; }
        setScanning(true);
      } catch (e) {
        if (cancelled) return;
        const msg = `${e instanceof Error ? e.name + " " + e.message : e}`;
        setCamErr(/NotAllowed|Permission/i.test(msg) ? t("ไม่ได้รับอนุญาตให้ใช้กล้อง กรุณากดอนุญาตกล้องในเบราว์เซอร์ แล้วลองใหม่")
          : /NotFound|no camera|Devices/i.test(msg) ? t("ไม่พบกล้องในอุปกรณ์นี้") : t("เปิดกล้องไม่สำเร็จ: {m}", { m: e instanceof Error ? e.message : t("ลองใหม่อีกครั้ง") }));
        setScanning(false);
      }
    }
    const timer = setTimeout(start, 250); // รอให้ช่องวิดีโอพร้อมก่อนเริ่ม (กัน React เริ่ม/ปิดซ้ำ)
    return () => { cancelled = true; clearTimeout(timer); };
  }, [camOpen, router, stopCamera, t]);

  function reopen() { setCamErr(""); setCamOpen(true); }

  return (
    <>
      <section className="card p-6 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-orange-50 text-brand">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10" /></svg>
        </div>
        <h2 className="mt-3 text-[1.125rem] font-extrabold">{t("สแกน QR ที่หน้างาน")}</h2>
        <p className="mt-1 text-[0.875rem] text-muted">{t("สแกน QR รับคิวที่หน้างานแล้วเลือกสาขาเพื่อรับคิวปรึกษาพอร์ต หรือสแกน QR แบบประเมินหลังเยี่ยมชมงาน")}</p>
        <button type="button" onClick={reopen} className="btn mt-4 w-full">📷 {t("เปิดกล้องสแกน")}</button>
        <p className="mt-3 text-[0.8125rem] text-muted">{t("ต้องเช็คอินที่งานก่อนจึงจะรับคิวได้")}</p>
      </section>

      {camOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-black shadow-2xl">
            <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-black/60 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <span className={`inline-block h-2 w-2 rounded-full ${scanning ? "animate-pulse bg-green-400" : "bg-yellow-400"}`} />
                {scanning ? t("กำลังสแกน...") : camErr ? t("เปิดกล้องไม่ได้") : t("กำลังเปิดกล้อง...")}
              </div>
              <button onClick={stopCamera} aria-label={t("ปิดกล้อง")} className="grid h-8 w-8 place-items-center rounded-full bg-white/20 text-white hover:bg-white/30">✕</button>
            </div>
            <div id={REGION} className="scan-region aspect-[3/4] w-full bg-black" />
            {scanning && !camErr && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="relative h-56 w-56">
                  <i className="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-4 border-t-4 border-[#ff7a00]" />
                  <i className="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-4 border-t-4 border-[#ff7a00]" />
                  <i className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-4 border-l-4 border-[#ff7a00]" />
                  <i className="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-4 border-r-4 border-[#ff7a00]" />
                  <b className="scan-line absolute inset-x-0 top-0 h-0.5 bg-[#ff7a00]/80" />
                </div>
              </div>
            )}
            {camErr && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 px-6 text-center">
                <p className="mb-4 text-sm font-bold text-white">{camErr}</p>
                <div className="flex gap-2">
                  <button onClick={() => { setCamErr(""); setCamOpen(false); setTimeout(() => setCamOpen(true), 50); }} className="rounded-xl bg-white/20 px-5 py-2.5 text-sm font-bold text-white">{t("ลองใหม่")}</button>
                  <button onClick={stopCamera} className="rounded-xl bg-[#ff7a00] px-5 py-2.5 text-sm font-bold text-white">{t("ปิด")}</button>
                </div>
              </div>
            )}
            {scanning && !camErr && (
              <div className="absolute inset-x-0 bottom-0 bg-black/60 py-3 text-center">
                <p className="text-xs text-white/70">{t("จ่อ QR ในกรอบสีส้ม")}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
