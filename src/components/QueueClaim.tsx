"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { notify } from "@/lib/toast";

/** รับคิวอัตโนมัติหลังสแกน QR (ส่งครั้งเดียว) สำเร็จแล้วไปหน้าตั๋วเพื่อดูรายละเอียดคิว */
export default function QueueClaim({ token, branch }: { token: string; branch: string | null }) {
  const router = useRouter();
  const { t } = useLang();
  const sent = useRef(false);
  const [state, setState] = useState<{ ok: boolean; msg: string } | null>(branch ? null : { ok: false, msg: t("QR รับคิวไม่ถูกต้อง กรุณาสแกน QR ที่โต๊ะสาขาอีกครั้ง") });

  useEffect(() => {
    if (!branch || sent.current) return;
    sent.current = true;
    (async () => {
      try {
        const r = await fetch("/api/queue/ticket", { method: "POST", body: JSON.stringify({ token }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { setState({ ok: false, msg: j.error ? t(j.error) : t("รับคิวไม่สำเร็จ") }); notify("error", t("รับคิวไม่สำเร็จ"), j.error ? t(j.error) : undefined); return; }
        notify("success", t("ได้รับคิวแล้ว"), t("สาขา {b}", { b: branch }));
        router.replace("/my");
        router.refresh();
      } catch { setState({ ok: false, msg: t("เชื่อมต่อไม่ได้ กรุณาลองใหม่") }); }
    })();
  }, [token, branch, router, t]);

  return (
    <section className="card p-6 text-center">
      {!state ? (
        <>
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-orange-200 border-t-brand" />
          <p className="mt-3 font-bold">{t("กำลังรับคิวสาขา {b}...", { b: branch ?? "" })}</p>
        </>
      ) : (
        <>
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-3xl">⚠️</div>
          <p className="mt-3 font-bold">{state.msg}</p>
          <div className="mt-4 flex flex-col gap-2">
            <Link href="/my" className="btn">{t("ไปที่ตั๋วของฉัน")}</Link>
            <Link href="/my/scan" className="btn btn-ghost">{t("สแกนใหม่")}</Link>
          </div>
        </>
      )}
    </section>
  );
}
