"use client";
import { useCallback, useEffect, useState } from "react";
import { confirmDialog, notify } from "@/lib/toast";

type Status = { configured: boolean; sender: string; site: string; withEmail: number; sent: number; pending: number };
type Res = { ok?: boolean; sent: number; failed: number; failures?: { name: string; reason: string }[]; done: boolean; last?: string; error?: string };

/** ส่งอีเมลแจ้งผู้สมัคร: ตั๋วเข้างานพร้อมแล้ว (ลิงก์เว็บ + วิธีล็อกอินรับ QR) */
export default function MailPanel() {
  const [st, setSt] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [testTo, setTestTo] = useState("");
  const [preview, setPreview] = useState<{ subject: string; html: string; to: string; forName: string; real: boolean } | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/admin/mail");
    if (r.ok) setSt(await r.json());
  }, []);
  useEffect(() => { // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function post(payload: Record<string, unknown>): Promise<Res> {
    const r = await fetch("/api/admin/mail", { method: "POST", body: JSON.stringify(payload) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { sent: 0, failed: 0, done: true, error: j.error || "ส่งไม่สำเร็จ" };
    return j;
  }

  async function openPreview() {
    const r = await fetch("/api/admin/mail/preview");
    if (r.ok) setPreview(await r.json());
    else notify("error", "เปิดตัวอย่างไม่สำเร็จ", "กรุณาลองใหม่");
  }

  async function sendTest() {
    if (!testTo.trim()) return;
    setBusy(true);
    const j = await post({ mode: "test", to: testTo.trim() });
    setBusy(false);
    if (j.error) notify("error", "ส่งอีเมลทดสอบไม่สำเร็จ", j.error);
    else notify("success", "ส่งอีเมลทดสอบแล้ว", `ตรวจกล่องจดหมาย (และสแปม) ของ ${testTo.trim()}`);
  }

  async function sendBulk(mode: "pending" | "all") {
    if (!st) return;
    const n = mode === "pending" ? st.pending : st.withEmail;
    if (n === 0) { notify("info", "ไม่มีผู้รับ", mode === "pending" ? "ทุกคนได้รับอีเมลแล้ว" : "ยังไม่มีผู้สมัครที่มีอีเมล"); return; }
    const ok = await confirmDialog(
      mode === "pending" ? "ส่งอีเมลให้ผู้ที่ยังไม่ได้รับ?" : "ส่งอีเมลซ้ำให้ทุกคน?",
      `จะส่งถึง ${n.toLocaleString("th-TH")} คน${n > 450 ? " (เกินโควตา Gmail ต่อวัน อาจส่งไม่ครบ)" : ""}`,
      { okLabel: "ส่งอีเมล", danger: mode === "all", highlight: `${n.toLocaleString("th-TH")} คน` },
    );
    if (!ok) return;
    setBusy(true); setProgress(0);
    let sent = 0, failed = 0, after = "";
    const failures: { name: string; reason: string }[] = [];
    for (let guard = 0; guard < 200; guard++) {
      const j = await post({ mode, after: after || undefined });
      if (j.error) { notify("error", "ส่งไม่สำเร็จ", j.error); break; }
      sent += j.sent; failed += j.failed; failures.push(...(j.failures ?? []));
      setProgress(Math.min(n, sent + failed));
      after = j.last ?? after;
      if (j.done) break;
    }
    setBusy(false);
    await load();
    if (failed > 0) notify("warn", `ส่งสำเร็จ ${sent} · ล้มเหลว ${failed}`, failures.slice(0, 3).map((f) => `${f.name}: ${f.reason}`).join(" | "));
    else notify("success", "ส่งอีเมลเรียบร้อย", `ส่งสำเร็จ ${sent.toLocaleString("th-TH")} คน`);
  }

  if (!st) return null;
  return (
    <section className="card p-4 md:p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[1rem] font-extrabold text-brand md:text-lg">ส่งอีเมลแจ้งผู้สมัคร</h2>
        <button onClick={openPreview} className="shrink-0 rounded-[10px] border border-line bg-white px-3 py-1.5 text-[0.8125rem] font-bold hover:bg-slate-50">ดูตัวอย่างอีเมล</button>
      </div>
      <p className="mt-1 text-[0.8125rem] leading-snug text-muted md:text-[0.875rem]">
        อีเมลบอกว่าตั๋วพร้อมแล้ว พร้อมภาพ QR ตั๋วของแต่ละคน (แนบเป็นไฟล์ .png ด้วย) ลิงก์เว็บ และวิธีเข้าสู่ระบบด้วย Google (ไม่ส่งให้ Walk-in)
      </p>

      {!st.configured ? (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[0.8125rem] leading-relaxed text-amber-900 md:text-[0.875rem]">
          <p className="font-bold">ยังไม่ได้ตั้งค่าอีเมลผู้ส่ง</p>
          <ol className="mt-1.5 list-decimal space-y-0.5 pl-5">
            <li>เปิด “การยืนยันตัวตน 2 ขั้นตอน” ในบัญชี Gmail ที่จะใช้ส่ง</li>
            <li>สร้าง “รหัสผ่านแอป (App Password)” ที่ myaccount.google.com/apppasswords</li>
            <li>ใส่ที่ Vercel → Settings → Environment Variables: <code>MAIL_USER</code> (อีเมลผู้ส่ง) และ <code>MAIL_PASSWORD</code> (รหัส 16 ตัว) แล้ว Redeploy</li>
          </ol>
        </div>
      ) : (
        <>
          <p className="mt-2 text-[0.75rem] text-muted">ผู้ส่ง: {st.sender} · ลิงก์ในอีเมล: {st.site}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[["มีอีเมล", st.withEmail], ["ส่งแล้ว", st.sent], ["ยังไม่ส่ง", st.pending]].map(([k, v]) => (
              <div key={k as string} className="rounded-xl bg-[#f6f7fb] p-2.5">
                <p className="text-[0.75rem] font-semibold text-muted">{k}</p>
                <p className="text-xl font-extrabold">{(v as number).toLocaleString("th-TH")}</p>
              </div>
            ))}
          </div>

          {busy && st.pending > 0 && progress > 0 && (
            <div className="mt-3">
              <div className="h-2 overflow-hidden rounded-full bg-[#eef1f6]"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.min(100, (progress / Math.max(1, st.pending)) * 100)}%` }} /></div>
              <p className="mt-1 text-center text-[0.75rem] text-muted">กำลังส่ง {progress.toLocaleString("th-TH")} / {st.pending.toLocaleString("th-TH")}</p>
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => sendBulk("pending")} disabled={busy} className="btn !min-h-11 flex-1 !px-4 !text-[0.875rem]">
              {busy ? "กำลังส่ง..." : `ส่งให้ผู้ที่ยังไม่ได้รับ (${st.pending.toLocaleString("th-TH")})`}
            </button>
            <button onClick={() => sendBulk("all")} disabled={busy} className="btn btn-ghost !min-h-11 !px-4 !text-[0.875rem]">ส่งซ้ำทุกคน</button>
          </div>

          <div className="mt-3 flex gap-2">
            <input className="field min-w-0 flex-1" type="email" placeholder="ส่งอีเมลทดสอบถึง (เช่น อีเมลของคุณ)" value={testTo} onChange={(e) => setTestTo(e.target.value)} autoCapitalize="none" />
            <button onClick={sendTest} disabled={busy || !testTo.trim()} className="btn btn-ghost !min-h-12 shrink-0 !px-4 !text-[0.875rem]">ส่งทดสอบ</button>
          </div>
        </>
      )}
      {preview && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-900/55 p-3 backdrop-blur-sm" onClick={() => setPreview(null)}>
          <div className="flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="border-b border-line px-4 py-3">
              <p className="text-[0.75rem] font-semibold text-muted">ตัวอย่างอีเมล {preview.real ? `(ข้อมูลของ ${preview.forName})` : "(ข้อมูลสมมติ)"}</p>
              <p className="mt-0.5 text-[0.875rem]"><span className="text-muted">ถึง:</span> {preview.to}</p>
              <p className="text-[0.9375rem] font-bold leading-snug">{preview.subject}</p>
            </div>
            <iframe title="ตัวอย่างอีเมล" srcDoc={preview.html} sandbox="" className="min-h-0 w-full flex-1 border-0 bg-[#f3f4f8]" style={{ height: "70dvh" }} />
            <div className="border-t border-line bg-[#f8fafc] p-2.5">
              <button onClick={() => setPreview(null)} className="btn btn-ghost w-full">ปิด</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
