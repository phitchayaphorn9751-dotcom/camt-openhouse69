"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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

/** หน้าสแกนของผู้เข้าร่วม: เปิดกล้องอัตโนมัติ สแกน QR รับคิว หรือ QR แบบประเมินที่ติดไว้หน้างาน */
export default function ScanView() {
  const router = useRouter();
  const [err, setErr] = useState("");
  const [on, setOn] = useState(false);
  const [round, setRound] = useState(0);
  const scanner = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const handled = useRef(false);

  useEffect(() => {
    let cancelled = false;
    handled.current = false;
    async function start() {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        setErr("เบราว์เซอร์นี้เปิดกล้องไม่ได้ (ต้องเข้าเว็บผ่าน https) ลองใช้แอปกล้องของมือถือสแกน QR แทน");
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
          if (!to) { notify("warn", "QR นี้ใช้ไม่ได้", "กรุณาสแกน QR รับคิวหรือ QR แบบประเมินที่ติดไว้ในงาน"); return; }
          handled.current = true;
          navigator.vibrate?.(60);
          void sc.stop().catch(() => {}).finally(() => router.push(to));
        };
        const qrbox = (vw: number) => { const w = Math.floor(Math.min(vw, 320) * 0.8); return { width: w, height: w }; };
        try {
          await sc.start({ facingMode: "environment" }, { fps: 10, qrbox, aspectRatio: 1 }, onDecoded, () => {});
        } catch (e1) {
          if (/NotAllowed|Permission/i.test(`${e1}`)) throw e1;
          const cams = await Html5Qrcode.getCameras();
          if (!cams.length) throw e1;
          const back = cams.find((c) => /back|rear|environment|หลัง/i.test(c.label)) ?? cams[cams.length - 1];
          await sc.start(back.id, { fps: 10, qrbox }, onDecoded, () => {});
        }
        if (cancelled) { void sc.stop().catch(() => {}); return; }
        setOn(true);
      } catch (e) {
        if (cancelled) return;
        const t = `${e instanceof Error ? e.name + " " + e.message : e}`;
        setErr(/NotAllowed|Permission/i.test(t) ? "ไม่ได้รับอนุญาตให้ใช้กล้อง กรุณากดอนุญาตกล้องในเบราว์เซอร์ แล้วลองใหม่"
          : /NotFound|no camera|Devices/i.test(t) ? "ไม่พบกล้องในอุปกรณ์นี้" : "เปิดกล้องไม่สำเร็จ ลองใหม่อีกครั้ง");
      }
    }
    const t = setTimeout(start, 200);
    return () => {
      cancelled = true; clearTimeout(t);
      const sc = scanner.current; scanner.current = null;
      if (sc) void sc.stop().then(() => sc.clear()).catch(() => {});
    };
  }, [router, round]);

  return (
    <section className="card overflow-hidden">
      <div className="border-b border-line px-5 py-4">
        <h2 className="text-[1.125rem] font-extrabold">สแกน QR ที่หน้างาน</h2>
        <p className="mt-0.5 text-[0.875rem] text-muted">สแกน QR ที่โต๊ะสาขาเพื่อ <b>รับคิวปรึกษาพอร์ต</b> หรือ QR <b>แบบประเมิน</b> หลังเยี่ยมชมงาน</p>
      </div>
      <div className="relative bg-black">
        <div id={REGION} className="scan-region aspect-square w-full" />
        {on && !err && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-56 w-56">
              <i className="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-4 border-t-4 border-[#F15A24]" />
              <i className="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-4 border-t-4 border-[#F15A24]" />
              <i className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-4 border-l-4 border-[#F15A24]" />
              <i className="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-4 border-r-4 border-[#F15A24]" />
              <b className="scan-line absolute inset-x-0 top-0 h-0.5 bg-[#F15A24]/80" />
            </div>
          </div>
        )}
        {!on && !err && <div className="absolute inset-0 grid place-items-center text-[0.875rem] font-semibold text-white/80">กำลังเปิดกล้อง...</div>}
        {err && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 px-6 text-center">
            <p className="mb-4 text-[0.875rem] font-bold text-white">{err}</p>
            <button onClick={() => { setErr(""); setOn(false); setRound((n) => n + 1); }} className="rounded-xl bg-white/20 px-5 py-2.5 text-[0.875rem] font-bold text-white">ลองใหม่</button>
          </div>
        )}
      </div>
      <p className="px-5 py-3 text-center text-[0.8125rem] text-muted">จ่อ QR ในกรอบสีส้ม · ต้องเช็คอินที่งานก่อนจึงจะรับคิวได้</p>
    </section>
  );
}
