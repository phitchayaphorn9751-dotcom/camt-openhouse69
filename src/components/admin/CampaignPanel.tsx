"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { confirmDialog, notify } from "@/lib/toast";
import type { Campaign } from "@/lib/mail-campaign";

type Stat = { config: Campaign; configured: boolean; total: number; sent: number; pending: number };
type Item = { id: string; name: string; email: string; status: "sent" | "pending"; sentAt: string | null };
type Res = { ok?: boolean; sent: number; failed: number; failures?: { name: string; reason: string }[]; done: boolean; last?: string; error?: string };
const fmt = (iso: string) => new Date(iso).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
const FIELDS: [keyof Campaign, string, number][] = [
  ["subject", "หัวเรื่องอีเมล", 1], ["body", "ข้อความ", 5], ["linkLabel", "ข้อความบนปุ่มลิงก์", 1], ["qrNote", "ข้อความใต้ภาพ QR", 1],
];

/**
 * ส่งอีเมลประกาศ (หัวข้อใหม่): ข้อความ + ลิงก์/QR (ไม่บังคับ) · ขั้นตอนเหมือนอีเมลตั๋ว
 * เลือกผู้รับ → เห็นตัวอย่างทันที → แก้ข้อความ → ดูตัวเลข → ส่ง/ส่งทดสอบ → ประวัติรายคน · "เริ่มประกาศใหม่" เมื่อจะส่งหัวข้ออื่น
 */
export default function CampaignPanel({ groups = [], tid, onChanged }: { groups?: { id: string; label: string }[]; tid: string; onChanged?: () => void }) {
  const [cfg, setCfg] = useState<Campaign | null>(null);
  const [saved, setSaved] = useState<Campaign | null>(null);
  const [st, setSt] = useState<{ total: number; sent: number; pending: number; configured: boolean } | null>(null);
  const [scope, setScope] = useState(() => groups.find((g) => /roblox/i.test(g.label))?.id ?? ""); // "" = ทุกคน · none · id กลุ่ม
  const [walkin, setWalkin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [total, setTotal] = useState(0);
  const [testTo, setTestTo] = useState("");
  const [preview, setPreview] = useState<{ html: string; subject: string } | null>(null);
  const [frameH, setFrameH] = useState(520);
  const [editing, setEditing] = useState(false);
  const [list, setList] = useState<Item[] | null>(null);
  const [showList, setShowList] = useState(false);
  const [filter, setFilter] = useState<"all" | "sent" | "pending">("all");
  const [more, setMore] = useState(50);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const q = `${scope ? `group=${scope}` : ""}${walkin ? `${scope ? "&" : ""}walkin=1` : ""}`;
  const load = useCallback(async () => {
    const [r, p, l] = await Promise.all([fetch(`/api/admin/mail/campaign?tid=${tid}${q ? `&${q}` : ""}`, { cache: "no-store" }), fetch(`/api/admin/mail/campaign?preview=1&tid=${tid}`, { cache: "no-store" }), fetch(`/api/admin/mail/campaign?list=1&tid=${tid}${q ? `&${q}` : ""}`, { cache: "no-store" })]);
    if (r.ok) { const j: Stat = await r.json(); setSt({ total: j.total, sent: j.sent, pending: j.pending, configured: j.configured }); setCfg((c) => c ?? j.config); setSaved(j.config); }
    if (p.ok) setPreview(await p.json());
    if (l.ok) setList((await l.json()).items);
  }, [q, tid]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const dirty = !!cfg && !!saved && JSON.stringify(cfg) !== JSON.stringify(saved);
  /** แก้ข้อความ: ตัวอย่างอัปเดตสดหลังหยุดพิมพ์ครู่หนึ่ง (ยังไม่บันทึกจนกว่าจะกดบันทึก) */
  function edit(k: keyof Campaign, v: string) {
    if (!cfg) return;
    const next = { ...cfg, [k]: v };
    setCfg(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const r = await fetch("/api/admin/mail/campaign", { method: "POST", body: JSON.stringify({ mode: "preview", tid, config: next }) });
      if (r.ok) setPreview(await r.json());
    }, 500);
  }
  function pickImage(f: File | undefined) {
    if (!f) return;
    if (f.size > 300_000) { notify("error", "รูปใหญ่เกินไป", "ใช้ไฟล์ไม่เกิน 300KB (png หรือ jpg)"); return; }
    const rd = new FileReader();
    rd.onload = () => { if (typeof rd.result === "string") edit("qrImage", rd.result); };
    rd.readAsDataURL(f);
  }

  async function save() {
    if (!cfg) return;
    setBusy(true);
    const r = await fetch("/api/admin/mail/campaign", { method: "PUT", body: JSON.stringify({ config: cfg }) });
    setBusy(false);
    if (!r.ok) { notify("error", "บันทึกไม่สำเร็จ"); return; }
    const j = await r.json(); setCfg(j.config); setSaved(j.config);
    if (cfg.linkUrl && !j.config.linkUrl) notify("warn", "ลิงก์ไม่ถูกต้อง", "ต้องขึ้นต้นด้วย https:// (ช่องลิงก์ถูกล้างแล้ว)"); else notify("success", "บันทึกเทมเพลตแล้ว", "อีเมลที่ส่งต่อจากนี้จะใช้ข้อความใหม่");
    await load(); onChanged?.();
  }

  async function post(payload: Record<string, unknown>): Promise<Res> {
    const r = await fetch("/api/admin/mail/campaign", { method: "POST", body: JSON.stringify({ ...payload, tid, group: scope || undefined }) });
    const j = await r.json().catch(() => ({}));
    return r.ok ? j : { sent: 0, failed: 0, done: true, error: j.error || "ส่งไม่สำเร็จ" };
  }
  async function sendTest() {
    if (!testTo.trim()) return;
    setBusy(true);
    const j = await post({ mode: "test", to: testTo.trim() });
    setBusy(false);
    if (j.error) notify("error", "ส่งอีเมลทดสอบไม่สำเร็จ", j.error); else notify("success", "ส่งอีเมลทดสอบแล้ว", `ตรวจกล่องจดหมาย (และสแปม) ของ ${testTo.trim()}`);
  }
  async function sendBulk() {
    if (!st) return;
    const n = st.pending;
    if (n === 0) { notify("info", "ไม่มีผู้รับ", "ทุกคนในขอบเขตนี้ได้รับประกาศแล้ว"); return; }
    if (!(await confirmDialog("ส่งประกาศให้ผู้ที่ยังไม่ได้รับ?", `จะส่งถึง ${n.toLocaleString("th-TH")} คน${n > 450 ? " (เกินโควตา Gmail ต่อวัน อาจส่งไม่ครบ ส่งต่อได้พรุ่งนี้)" : ""}`, { okLabel: "ส่งอีเมล", highlight: `${n.toLocaleString("th-TH")} คน` }))) return;
    setBusy(true); setProgress(0); setTotal(n);
    let sent = 0, failed = 0, after = "";
    const failures: { name: string; reason: string }[] = [];
    for (let guard = 0; guard < 200; guard++) {
      const j = await post({ mode: "pending", after: after || undefined, walkin });
      if (j.error) { notify("error", "ส่งไม่สำเร็จ", j.error); break; }
      sent += j.sent; failed += j.failed; failures.push(...(j.failures ?? []));
      setProgress(Math.min(n, sent + failed)); after = j.last ?? after;
      fetch(`/api/admin/mail/campaign?tid=${tid}${q ? `&${q}` : ""}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((s: Stat | null) => { if (s) setSt({ total: s.total, sent: s.sent, pending: s.pending, configured: s.configured }); }).catch(() => {});
      if (j.done) break;
    }
    setBusy(false);
    await load();
    if (failed > 0) notify("warn", `ส่งสำเร็จ ${sent} · ล้มเหลว ${failed}`, failures.slice(0, 3).map((f) => `${f.name}: ${f.reason}`).join(" | "));
    else notify("success", "ส่งประกาศเรียบร้อย", `ส่งสำเร็จ ${sent.toLocaleString("th-TH")} คน`);
  }

  if (!cfg) return null;
  const urlBad = !!cfg.linkUrl && !/^https?:\/\//i.test(cfg.linkUrl);
  const rows = (list ?? []).filter((x) => filter === "all" || x.status === filter);
  return (
    <section className="card p-4 md:p-5">
      <h2 className="text-[1rem] font-extrabold text-brand md:text-lg">ส่งอีเมล: {cfg.name}</h2>

      {groups.length > 0 && (
        <div className="mt-3 rounded-xl border border-line bg-surface-2 p-3">
          <label className="mb-1 block text-[0.875rem] font-bold">ส่งให้</label>
          <select value={scope} onChange={(e) => { setScope(e.target.value); setList(null); }} disabled={busy} className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-[0.9375rem]">
            <option value="">ทุกคน</option>
            <option value="none">ผู้เข้าร่วม (ไม่อยู่กลุ่มใด)</option>
            {groups.map((g) => <option key={g.id} value={g.id}>กลุ่ม {g.label}</option>)}
          </select>
        </div>
      )}

      {/* ตัวอย่างอีเมลที่จะส่ง แสดงเลยไม่ต้องกดปุ่ม */}
      {preview && (
        <div className="mt-3 overflow-hidden rounded-xl border border-line">
          <div className="border-b border-line bg-surface-2 px-3.5 py-2.5">
            <p className="truncate text-[0.8125rem] text-muted">ถึง: ผู้รับในขอบเขตที่เลือก</p>
            <p className="text-[0.875rem] font-bold leading-snug">{preview.subject}</p>
          </div>
          <iframe title="ตัวอย่างอีเมลประกาศ" srcDoc={preview.html} sandbox="allow-same-origin" scrolling="no" className="block w-full border-0 bg-surface-2" style={{ height: frameH }}
            onLoad={(e) => { const d = e.currentTarget.contentDocument; if (d) setFrameH(Math.max(360, d.documentElement.scrollHeight)); }} />
        </div>
      )}

      <div className="mt-3">
        <button onClick={() => setEditing((v) => !v)} className="flex w-full items-center justify-between rounded-xl border border-line bg-surface px-3.5 py-2.5 text-left text-[0.9375rem] font-bold hover:bg-slate-50">
          <span>แก้ไขข้อความอีเมล</span><span className="text-[0.8125rem] font-semibold text-brand">{editing ? "ซ่อน" : "แก้ไข"}</span>
        </button>
        {editing && (
          <div className="mt-3 space-y-3">
            <p className="text-[0.8125rem] leading-snug text-muted">ตัวอย่างด้านบนเปลี่ยนตามที่พิมพ์ (ยังไม่บันทึกจนกว่าจะกดบันทึก) ลิงก์และรูป QR ไม่บังคับ ไม่ใส่ = ไม่แสดงปุ่ม/QR</p>
            <div><label className="lbl">ชื่อเทมเพลต (ไว้เลือกตอนส่ง)</label><input className="field" value={cfg.name} onChange={(e) => edit("name", e.target.value)} maxLength={80} /></div>
            {FIELDS.slice(0, 2).map(([k, label, rows]) => (
              <div key={k}><label className="lbl">{label}</label>{rows === 1 ? <input className="field" value={cfg[k]} onChange={(e) => edit(k, e.target.value)} /> : <textarea className="field !h-auto" rows={rows} value={cfg[k]} onChange={(e) => edit(k, e.target.value)} />}</div>
            ))}
            <div>
              <label className="lbl">ลิงก์ (ไม่บังคับ · ขึ้นต้นด้วย https://)</label>
              <input className="field" value={cfg.linkUrl} onChange={(e) => edit("linkUrl", e.target.value)} placeholder="https://" inputMode="url" autoCapitalize="none" />
              {urlBad && <p className="mt-1 text-[0.8125rem] text-red-600">ลิงก์ต้องขึ้นต้นด้วย https://</p>}
            </div>
            {FIELDS.slice(2).map(([k, label]) => (
              <div key={k}><label className="lbl">{label}</label><input className="field" value={cfg[k]} onChange={(e) => edit(k, e.target.value)} /></div>
            ))}
            <div>
              <label className="lbl">รูป QR (อัปโหลดเองได้ ถ้าไม่ใส่ แต่มีลิงก์ ระบบสร้าง QR จากลิงก์ให้)</label>
              <div className="flex flex-wrap items-center gap-3">
                {cfg.qrImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cfg.qrImage} alt="QR" className="h-24 w-24 rounded-lg border border-line bg-white object-contain" />
                )}
                <input type="file" accept="image/png,image/jpeg" onChange={(e) => pickImage(e.target.files?.[0])} className="text-[0.8125rem]" />
                {cfg.qrImage && <button type="button" onClick={() => edit("qrImage", "")} className="rounded-lg border border-line px-3 py-1.5 text-[0.8125rem] font-semibold">ลบรูป</button>}
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => void save()} disabled={busy || !dirty} className="btn !min-h-11 flex-1 !text-[0.875rem]">{busy ? "กำลังบันทึก..." : "บันทึกข้อความ"}</button>
            </div>
          </div>
        )}
      </div>

      {st && !st.configured ? (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[0.8125rem] leading-relaxed text-amber-900 md:text-[0.875rem]">
          <p className="font-bold">ยังไม่ได้ตั้งค่าอีเมลผู้ส่ง</p>
          <p className="mt-1">ตั้ง MAIL_USER และ MAIL_PASSWORD ใน Vercel แล้ว Redeploy (ดูวิธีในกล่องอีเมลตั๋วด้านบน)</p>
        </div>
      ) : (
        <>
          {st && (
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[["มีอีเมล", st.total], ["ส่งแล้ว", st.sent], ["ยังไม่ส่ง", st.pending]].map(([k, v]) => (
                <div key={k as string} className="rounded-xl bg-surface-2 p-2.5"><p className="text-[0.8125rem] font-semibold text-muted">{k}</p><p className="text-xl font-extrabold">{(v as number).toLocaleString("th-TH")}</p></div>
              ))}
            </div>
          )}
          {busy && total > 0 && progress > 0 && (
            <div className="mt-3"><div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.min(100, (progress / Math.max(1, total)) * 100)}%` }} /></div>
              <p className="mt-1 text-center text-[0.8125rem] text-muted">กำลังส่ง {progress.toLocaleString("th-TH")} / {total.toLocaleString("th-TH")}</p></div>
          )}
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-[0.875rem]">
            <input type="checkbox" checked={walkin} onChange={(e) => setWalkin(e.target.checked)} className="h-4 w-4 accent-[#ff7a00]" disabled={busy} />
            <span>รวมผู้ที่ลงทะเบียนหน้างาน (Walk-in) ในการส่งกลุ่ม</span>
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => void sendBulk()} disabled={busy || dirty || urlBad} className="btn !min-h-11 flex-1 !px-4 !text-[0.875rem]">
              {busy ? "กำลังส่ง..." : `ส่งให้ผู้ที่ยังไม่ได้รับ (${(st?.pending ?? 0).toLocaleString("th-TH")})`}
            </button>
          </div>
          {dirty && <p className="mt-1 text-[0.8125rem] text-amber-700">ยังไม่ได้บันทึกข้อความ — กด “บันทึกข้อความ” ก่อนส่ง (ระบบส่งตามค่าที่บันทึกแล้ว)</p>}
          <div className="mt-3 flex gap-2">
            <input className="field min-w-0 flex-1" type="email" placeholder="ส่งอีเมลทดสอบถึง (เช่น อีเมลของคุณ)" value={testTo} onChange={(e) => setTestTo(e.target.value)} autoCapitalize="none" />
            <button onClick={() => void sendTest()} disabled={busy || !testTo.trim() || dirty || urlBad} className="btn btn-ghost !min-h-12 shrink-0 !px-4 !text-[0.875rem]">ส่งทดสอบ</button>
          </div>

          <div className="mt-4 border-t border-line pt-3">
            <button onClick={() => setShowList((v) => !v)} className="flex w-full items-center justify-between text-left text-[0.9375rem] font-bold">
              <span>ประวัติการส่งรายคน</span><span className="text-[0.8125rem] font-semibold text-brand">{showList ? "ซ่อน" : "ดูรายชื่อ"}</span>
            </button>
            {showList && (
              <div className="mt-2.5">
                <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2">
                  {([["all", "ทั้งหมด"], ["sent", "ส่งแล้ว"], ["pending", "ยังไม่ส่ง"]] as const).map(([k, label]) => (
                    <button key={k} onClick={() => { setFilter(k); setMore(50); }} className={`shrink-0 rounded-[10px] border px-3 py-1.5 text-[0.8125rem] font-semibold ${filter === k ? "border-brand bg-brand text-white" : "border-line bg-surface"}`}>{label} {(list ?? []).filter((x) => k === "all" || x.status === k).length}</button>
                  ))}
                </div>
                {rows.length === 0 ? <p className="py-6 text-center text-[0.875rem] text-muted">ไม่มีรายการ</p> : (
                  <>
                    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                      {rows.slice(0, more).map((x) => (
                        <li key={x.id} className="flex items-start justify-between gap-3 px-3 py-2.5">
                          <div className="min-w-0"><p className="truncate text-[0.875rem] font-semibold">{x.name}</p><p className="truncate text-[0.8125rem] text-muted">{x.email}</p></div>
                          <div className="shrink-0 text-right">
                            <span className={`inline-block rounded-md px-2 py-0.5 text-[0.8125rem] font-bold ${x.status === "sent" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{x.status === "sent" ? "ส่งแล้ว" : "ยังไม่ส่ง"}</span>
                            {x.sentAt && <p className="mt-0.5 text-[0.8125rem] text-muted">{fmt(x.sentAt)}</p>}
                          </div>
                        </li>
                      ))}
                    </ul>
                    {rows.length > more && <button onClick={() => setMore((m) => m + 50)} className="mt-2 w-full rounded-xl border border-line bg-surface py-2 text-[0.875rem] font-semibold">ดูเพิ่ม ({rows.length - more})</button>}
                  </>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
