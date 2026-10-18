"use client";
import { useCallback, useEffect, useState } from "react";
import { confirmDialog, notify } from "@/lib/toast";

type Status = { configured: boolean; sender: string; site: string; includeLink: boolean; withEmail: number; sent: number; pending: number };
type Item = { id: string; name: string; email: string; status: "sent" | "pending" | "failed"; sentAt: string | null; count: number; error: string | null };
const fmt = (iso: string) => new Date(iso).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
type Res = { ok?: boolean; sent: number; failed: number; failures?: { name: string; reason: string }[]; done: boolean; last?: string; error?: string };

/** ส่งอีเมลแจ้งผู้สมัคร: ตั๋วเข้างานพร้อมแล้ว (ลิงก์เว็บ + วิธีล็อกอินรับ QR) */
export default function MailPanel() {
  const [st, setSt] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [testTo, setTestTo] = useState("");
  const [list, setList] = useState<Item[] | null>(null);
  const [showList, setShowList] = useState(false);
  const [filter, setFilter] = useState<"all" | "sent" | "pending" | "failed">("all");
  const [more, setMore] = useState(50);
  const [walkin, setWalkin] = useState(false);
  const [variant, setVariant] = useState<"auto" | "full" | "nolink" | "plain">("auto");
  const [preview, setPreview] = useState<{ subject: string; html: string; to: string; forName: string; real: boolean } | null>(null);

  const load = useCallback(async () => {
    const w = walkin ? "&walkin=1" : "";
    const r = await fetch(`/api/admin/mail?x=1${w}`);
    if (r.ok) setSt(await r.json());
    const l = await fetch(`/api/admin/mail?list=1${w}`);
    if (l.ok) setList((await l.json()).items);
  }, [walkin]);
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
    const j = await post({ mode: "test", to: testTo.trim(), variant });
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
      const j = await post({ mode, after: after || undefined, walkin });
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
        อีเมลบอกว่าตั๋วพร้อมแล้ว พร้อมภาพ QR ตั๋วของแต่ละคน (แนบเป็นไฟล์ .png ด้วย) ลิงก์เว็บ และวิธีเข้าสู่ระบบด้วย Google (ค่าเริ่มต้นไม่รวม Walk-in)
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
          <p className="mt-2 text-[0.75rem] text-muted">ผู้ส่ง: {st.sender} · ลิงก์เว็บในอีเมล: {st.includeLink ? st.site : "ไม่ใส่ (กันตกสแปม)"}</p>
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

          <details className="mt-3 rounded-xl border border-line bg-[#f8fafc] p-3 text-[0.8125rem] leading-relaxed text-slate-600">
            <summary className="cursor-pointer font-bold text-ink">อีเมลเข้าสแปม / ไม่เห็นภาพ QR ทำอย่างไร</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Gmail จะซ่อนรูปในอีเมลที่อยู่ในสแปม กด “ไม่ใช่จดหมายขยะ” แล้วภาพ QR จะแสดง หรือเปิดไฟล์ .png ที่แนบมาแทน</li>
              <li>ทดสอบแล้วพบว่าลิงก์โดเมน vercel.app ทำให้ตกสแปม อีเมลจริงจึงไม่ใส่ลิงก์เว็บ (มีแต่ภาพ QR และไฟล์แนบ) ถ้ามีโดเมนของคณะแล้ว ตั้ง SITE_URL และ MAIL_INCLUDE_LINK=1 บน Vercel เพื่อใส่ลิงก์กลับมา</li>
              <li>ทางแก้ระยะยาว: ใช้บัญชีองค์กร (เช่น Google Workspace ของ มช./CAMT) เป็นผู้ส่ง และใช้โดเมนของคณะแทน vercel.app</li>
              <li>ระบบเว้นช่วงระหว่างการส่งแต่ละฉบับเพื่อไม่ให้ดูเหมือนส่งรัว แนะนำส่งเป็นรอบ ไม่ต้องส่งทั้งหมดในครั้งเดียว</li>
              <li>แจ้งผู้สมัครไว้ด้วยว่า ถ้าไม่เห็นอีเมลให้เช็คโฟลเดอร์สแปม ผู้สมัครรับตั๋วจากเว็บด้วยการล็อกอิน Google ได้เสมอ</li>
            </ul>
          </details>

          <label className="mt-3 flex cursor-pointer items-center gap-2 text-[0.875rem]">
            <input type="checkbox" checked={walkin} onChange={(e) => setWalkin(e.target.checked)} className="h-4 w-4 accent-[#f15a24]" />
            <span>รวมผู้ที่ลงทะเบียนหน้างาน (Walk-in) ในการส่งกลุ่ม</span>
          </label>

          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => sendBulk("pending")} disabled={busy} className="btn !min-h-11 flex-1 !px-4 !text-[0.875rem]">
              {busy ? "กำลังส่ง..." : `ส่งให้ผู้ที่ยังไม่ได้รับ (${st.pending.toLocaleString("th-TH")})`}
            </button>
            <button onClick={() => sendBulk("all")} disabled={busy} className="btn btn-ghost !min-h-11 !px-4 !text-[0.875rem]">ส่งซ้ำทุกคน</button>
          </div>

          <select className="field mt-3" value={variant} onChange={(e) => setVariant(e.target.value as typeof variant)} aria-label="รูปแบบอีเมลทดสอบ">
            <option value="auto">ทดสอบแบบที่ส่งจริง (ภาพ QR ไม่มีลิงก์เว็บ)</option>
            <option value="full">ทดสอบแบบมีลิงก์เว็บ + ภาพ QR (เทียบสแปม)</option>
            <option value="plain">ทดสอบข้อความล้วน (ไม่มีลิงก์/ภาพ)</option>
          </select>
          <div className="mt-2 flex gap-2">
            <input className="field min-w-0 flex-1" type="email" placeholder="ส่งอีเมลทดสอบถึง (เช่น อีเมลของคุณ)" value={testTo} onChange={(e) => setTestTo(e.target.value)} autoCapitalize="none" />
            <button onClick={sendTest} disabled={busy || !testTo.trim()} className="btn btn-ghost !min-h-12 shrink-0 !px-4 !text-[0.875rem]">ส่งทดสอบ</button>
          </div>
        </>
      )}
      {st.configured && (
        <div className="mt-4 border-t border-line pt-3">
          <button onClick={() => setShowList((v) => !v)} className="flex w-full items-center justify-between text-left text-[0.9375rem] font-bold">
            <span>ประวัติการส่งรายคน</span>
            <span className="text-[0.8125rem] font-semibold text-brand">{showList ? "ซ่อน" : "ดูรายชื่อ"}</span>
          </button>
          {showList && (
            <div className="mt-2.5">
              <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2">
                {([["all", "ทั้งหมด"], ["sent", "ส่งแล้ว"], ["pending", "ยังไม่ส่ง"], ["failed", "ล้มเหลว"]] as const).map(([k, label]) => {
                  const n = (list ?? []).filter((x) => k === "all" || x.status === k).length;
                  return (
                    <button key={k} onClick={() => { setFilter(k); setMore(50); }} className={`shrink-0 rounded-[10px] border px-3 py-1.5 text-[0.8125rem] font-semibold ${filter === k ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>
                      {label} {n}
                    </button>
                  );
                })}
              </div>
              {(() => {
                const rows = (list ?? []).filter((x) => filter === "all" || x.status === filter);
                if (rows.length === 0) return <p className="py-6 text-center text-[0.875rem] text-muted">ไม่มีรายการ</p>;
                return (
                  <>
                    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                      {rows.slice(0, more).map((x) => (
                        <li key={x.id} className="flex items-start justify-between gap-3 px-3 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-[0.875rem] font-semibold">{x.name}</p>
                            <p className="truncate text-[0.75rem] text-muted">{x.email}</p>
                            {x.status === "failed" && x.error && <p className="mt-0.5 text-[0.75rem] text-red-600">{x.error}</p>}
                          </div>
                          <div className="shrink-0 text-right">
                            <span className={`inline-block rounded-md px-2 py-0.5 text-[0.75rem] font-bold ${x.status === "sent" ? "bg-emerald-50 text-emerald-700" : x.status === "failed" ? "bg-red-50 text-red-600" : "bg-slate-100 text-slate-500"}`}>
                              {x.status === "sent" ? "ส่งแล้ว" : x.status === "failed" ? "ล้มเหลว" : "ยังไม่ส่ง"}
                            </span>
                            {x.sentAt && <p className="mt-0.5 text-[0.75rem] text-muted">{fmt(x.sentAt)}{x.count > 1 ? ` · ${x.count} ครั้ง` : ""}</p>}
                          </div>
                        </li>
                      ))}
                    </ul>
                    {rows.length > more && <button onClick={() => setMore((m) => m + 50)} className="mt-2 w-full rounded-xl border border-line bg-white py-2 text-[0.875rem] font-semibold">ดูเพิ่ม ({rows.length - more})</button>}
                  </>
                );
              })()}
              <p className="mt-2 text-[0.75rem] leading-snug text-muted">อีเมลที่ส่งออกไปดูได้ที่โฟลเดอร์ “จดหมายที่ส่งแล้ว (Sent)” ของ Gmail ผู้ส่งด้วย เด็กที่ไม่ได้รับ ให้เช็คโฟลเดอร์สแปมก่อน</p>
            </div>
          )}
        </div>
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
