"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { confirmDialog, notify } from "@/lib/toast";
import type { Campaign } from "@/lib/mail-campaign";

type Stat = { config: Campaign; configured: boolean; total: number; sent: number; pending: number };
type Res = { ok?: boolean; sent: number; failed: number; failures?: { name: string; reason: string }[]; done: boolean; last?: string; error?: string };
const FIELDS: [keyof Campaign, string, number, string?][] = [
  ["subject", "หัวเรื่องอีเมล", 1], ["body", "ข้อความ", 4], ["linkLabel", "ข้อความบนปุ่มลิงก์", 1], ["qrNote", "ข้อความใต้ภาพ QR", 1],
];

/** ส่งประกาศหัวข้อใหม่ (เช่น ลิงก์ LINE OpenChat + ภาพ QR) ให้ผู้สมัคร: ใส่ลิงก์ → ระบบสร้าง QR ให้เอง · ติดตามว่าใครได้รับประกาศนี้แล้ว แยกจากอีเมลตั๋วเข้างาน */
export default function CampaignPanel({ groups = [] }: { groups?: { id: string; label: string }[] }) {
  const [cfg, setCfg] = useState<Campaign | null>(null);
  const [saved, setSaved] = useState<Campaign | null>(null);
  const [st, setSt] = useState<{ total: number; sent: number; pending: number; configured: boolean } | null>(null);
  // ค่าเริ่มต้น: กลุ่ม Roblox (ถ้ามี) กันส่งลิงก์ของกลุ่มหนึ่งให้ทุกคนโดยไม่ตั้งใจ · "" = ทุกคน · none · id กลุ่ม
  const [scope, setScope] = useState(() => groups.find((g) => /roblox/i.test(g.label))?.id ?? "");
  const [walkin, setWalkin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [total, setTotal] = useState(0);
  const [testTo, setTestTo] = useState("");
  const [preview, setPreview] = useState<{ html: string } | null>(null);
  const [frameH, setFrameH] = useState(560);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const q = `${scope ? `group=${scope}` : ""}${walkin ? `${scope ? "&" : ""}walkin=1` : ""}`;
  const loadStat = useCallback(async () => {
    const r = await fetch(`/api/admin/mail/campaign?${q}`, { cache: "no-store" });
    if (!r.ok) return;
    const j: Stat = await r.json();
    setSt({ total: j.total, sent: j.sent, pending: j.pending, configured: j.configured });
    setCfg((c) => c ?? j.config); setSaved(j.config);
  }, [q]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void loadStat(); }, [loadStat]);

  const loadPreview = useCallback(async () => {
    const r = await fetch("/api/admin/mail/campaign?preview=1", { cache: "no-store" });
    if (r.ok) setPreview(await r.json());
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (open) void loadPreview(); }, [open, loadPreview]);

  const dirty = !!cfg && !!saved && JSON.stringify(cfg) !== JSON.stringify(saved);
  const set = (k: keyof Campaign, v: string) => setCfg((c) => (c ? { ...c, [k]: v } : c));

  function pickImage(f: File | undefined) {
    if (!f) return;
    if (f.size > 300_000) { notify("error", "รูปใหญ่เกินไป", "ใช้ไฟล์ไม่เกิน 300KB (png หรือ jpg)"); return; }
    const rd = new FileReader();
    rd.onload = () => { if (typeof rd.result === "string") set("qrImage", rd.result); };
    rd.readAsDataURL(f);
  }

  async function save() {
    if (!cfg) return;
    setBusy(true);
    const r = await fetch("/api/admin/mail/campaign", { method: "PUT", body: JSON.stringify({ config: cfg }) });
    setBusy(false);
    if (!r.ok) { notify("error", "บันทึกไม่สำเร็จ"); return; }
    const j = await r.json(); setCfg(j.config); setSaved(j.config);
    if (j.config.linkUrl !== cfg.linkUrl) notify("warn", "ลิงก์ไม่ถูกต้อง", "ต้องขึ้นต้นด้วย https:// (ช่องลิงก์ถูกล้างแล้ว)"); else notify("success", "บันทึกแล้ว");
    if (timer.current) clearTimeout(timer.current);
    await loadPreview();
  }

  async function post(payload: Record<string, unknown>): Promise<Res> {
    const r = await fetch("/api/admin/mail/campaign", { method: "POST", body: JSON.stringify({ ...payload, group: scope || undefined }) });
    const j = await r.json().catch(() => ({}));
    return r.ok ? j : { sent: 0, failed: 0, done: true, error: j.error || "ส่งไม่สำเร็จ" };
  }
  async function sendTest() {
    if (!testTo.trim()) return;
    setBusy(true);
    const j = await post({ mode: "test", to: testTo.trim() });
    setBusy(false);
    if (j.error) notify("error", "ส่งทดสอบไม่สำเร็จ", j.error); else notify("success", "ส่งอีเมลทดสอบแล้ว", `ตรวจกล่องจดหมาย (และสแปม) ของ ${testTo.trim()}`);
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
      void loadStat();
      if (j.done) break;
    }
    setBusy(false);
    await loadStat();
    if (failed > 0) notify("warn", `ส่งสำเร็จ ${sent} · ล้มเหลว ${failed}`, failures.slice(0, 3).map((f) => `${f.name}: ${f.reason}`).join(" | "));
    else notify("success", "ส่งประกาศเรียบร้อย", `ส่งสำเร็จ ${sent.toLocaleString("th-TH")} คน`);
  }

  if (!cfg) return null;
  const urlOk = /^https?:\/\//i.test(cfg.linkUrl);
  return (
    <section className="card p-4 md:p-5">
      <h2 className="text-[1rem] font-extrabold text-brand md:text-lg">ส่งประกาศ: ลิงก์ OpenChat + QR</h2>
      <p className="mt-1 text-[0.8125rem] leading-snug text-muted">ใส่ลิงก์ OpenChat ระบบสร้างภาพ QR ให้เอง ส่งแยกจากอีเมลตั๋วเข้างาน และจำว่าใครได้รับประกาศนี้แล้ว (อีเมลเดียวที่มีหลายคนได้ฉบับเดียว)</p>

      <div className="mt-3 space-y-3">
        <div>
          <label className="lbl">ลิงก์ OpenChat (ขึ้นต้นด้วย https://)</label>
          <input className="field" value={cfg.linkUrl} onChange={(e) => set("linkUrl", e.target.value)} placeholder="https://line.me/ti/g2/…" inputMode="url" autoCapitalize="none" />
          {cfg.linkUrl && !urlOk && <p className="mt-1 text-[0.8125rem] text-red-600">ลิงก์ต้องขึ้นต้นด้วย https://</p>}
        </div>
        <div>
          <label className="lbl">รูป QR ของ OpenChat (อัปโหลดเองได้ ถ้าไม่ใส่ ระบบสร้าง QR จากลิงก์ให้)</label>
          <div className="flex flex-wrap items-center gap-3">
            {cfg.qrImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cfg.qrImage} alt="QR" className="h-24 w-24 rounded-lg border border-line bg-white object-contain" />
            )}
            <input type="file" accept="image/png,image/jpeg" onChange={(e) => void pickImage(e.target.files?.[0])} className="text-[0.8125rem]" />
            {cfg.qrImage && <button type="button" onClick={() => set("qrImage", "")} className="rounded-lg border border-line px-3 py-1.5 text-[0.8125rem] font-semibold">ลบรูป (ใช้ QR ที่ระบบสร้างให้)</button>}
          </div>
        </div>
        {FIELDS.map(([k, label, rows]) => (
          <div key={k}>
            <label className="lbl">{label}</label>
            {rows === 1 ? <input className="field" value={cfg[k]} onChange={(e) => set(k, e.target.value)} /> : <textarea className="field !h-auto" rows={rows} value={cfg[k]} onChange={(e) => set(k, e.target.value)} />}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => void save()} disabled={busy || !dirty} className="btn !min-h-11 !px-5 !text-[0.875rem]">บันทึก</button>
          <button onClick={() => setOpen((v) => !v)} className="btn btn-ghost !min-h-11 !px-4 !text-[0.875rem]">{open ? "ซ่อนตัวอย่าง" : "ดูตัวอย่างอีเมล"}</button>
          {dirty && <span className="text-[0.8125rem] text-amber-700">ยังไม่ได้บันทึก (ส่งอีเมลใช้ค่าที่บันทึกแล้ว)</span>}
        </div>
        {open && (
          <div className="overflow-hidden rounded-xl border border-line">
            {preview?.html ? (
              <iframe title="ตัวอย่างอีเมลประกาศ" srcDoc={preview.html} sandbox="allow-same-origin" scrolling="no" className="block w-full border-0 bg-surface-2" style={{ height: frameH }}
                onLoad={(e) => { const d = e.currentTarget.contentDocument; if (d) setFrameH(Math.max(420, d.documentElement.scrollHeight)); }} />
            ) : <p className="p-6 text-center text-[0.875rem] text-muted">ใส่ลิงก์และกดบันทึก แล้วตัวอย่างจะขึ้นที่นี่</p>}
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-line pt-3">
        <label className="lbl">ส่งให้</label>
        <select className="field" value={scope} onChange={(e) => setScope(e.target.value)} disabled={busy}>
          <option value="">ทุกคน</option>
          <option value="none">ผู้เข้าร่วม (ไม่อยู่กลุ่มใด)</option>
          {groups.map((g) => <option key={g.id} value={g.id}>กลุ่ม {g.label}</option>)}
        </select>
        <label className="mt-2 flex cursor-pointer items-center gap-2 text-[0.875rem]">
          <input type="checkbox" checked={walkin} onChange={(e) => setWalkin(e.target.checked)} className="h-4 w-4 accent-[#ff7a00]" disabled={busy} />
          <span>รวมผู้ที่ลงทะเบียนหน้างาน (Walk-in)</span>
        </label>
        {st && (
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[["มีอีเมล", st.total], ["ได้รับแล้ว", st.sent], ["ยังไม่ได้รับ", st.pending]].map(([k, v]) => (
              <div key={k as string} className="rounded-xl bg-surface-2 p-2.5"><p className="text-[0.8125rem] font-semibold text-muted">{k}</p><p className="text-xl font-extrabold">{(v as number).toLocaleString("th-TH")}</p></div>
            ))}
          </div>
        )}
        {busy && total > 0 && progress > 0 && (
          <div className="mt-3"><div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.min(100, (progress / Math.max(1, total)) * 100)}%` }} /></div>
            <p className="mt-1 text-center text-[0.8125rem] text-muted">กำลังส่ง {progress.toLocaleString("th-TH")} / {total.toLocaleString("th-TH")}</p></div>
        )}
        <button onClick={() => void sendBulk()} disabled={busy || !urlOk || dirty || !st?.configured} className="btn mt-3 w-full !min-h-11 !text-[0.875rem]">
          {busy ? "กำลังส่ง..." : `ส่งประกาศให้ผู้ที่ยังไม่ได้รับ (${(st?.pending ?? 0).toLocaleString("th-TH")})`}
        </button>
        {!urlOk && <p className="mt-1 text-[0.8125rem] text-muted">ใส่ลิงก์ OpenChat และกดบันทึกก่อนจึงจะส่งได้</p>}
        <div className="mt-3 flex gap-2">
          <input className="field min-w-0 flex-1" type="email" placeholder="ส่งทดสอบถึง (เช่น อีเมลของคุณ)" value={testTo} onChange={(e) => setTestTo(e.target.value)} autoCapitalize="none" />
          <button onClick={() => void sendTest()} disabled={busy || !testTo.trim() || !urlOk || dirty} className="btn btn-ghost shrink-0 !min-h-12 !px-4 !text-[0.875rem]">ส่งทดสอบ</button>
        </div>
      </div>
    </section>
  );
}
