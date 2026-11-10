"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { notify } from "@/lib/toast";

/** อีเมลนี้มีผู้เข้าร่วมหลายคน (เช่น ผู้ปกครองสมัครให้ลูก): แถบสลับดูบัตรของแต่ละคน */
export default function PersonSwitch({ people, currentId }: { people: { id: string; name: string }[]; currentId: string }) {
  const router = useRouter();
  const { t } = useLang();
  const [busy, setBusy] = useState("");
  async function pick(id: string) {
    if (id === currentId || busy) return;
    setBusy(id);
    const r = await fetch("/api/me/who", { method: "POST", body: JSON.stringify({ id }) });
    if (r.ok) router.refresh(); else notify("error", t("สลับไม่สำเร็จ"), t("กรุณาลองใหม่"));
    setBusy("");
  }
  return (
    <div className="card p-3">
      <p className="mb-2 text-[0.8125rem] font-semibold text-muted">{t("อีเมลนี้มีผู้เข้าร่วม {n} คน เลือกดูบัตรของแต่ละคน", { n: String(people.length) })}</p>
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
        {people.map((p) => (
          <button key={p.id} onClick={() => pick(p.id)} disabled={!!busy}
            className={`shrink-0 rounded-xl border px-3.5 py-2 text-[0.875rem] font-bold ${p.id === currentId ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink"}`}>
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
