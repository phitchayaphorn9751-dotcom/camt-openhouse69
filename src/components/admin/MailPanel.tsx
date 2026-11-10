"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { confirmDialog, notify } from "@/lib/toast";

type Status = { configured: boolean; sender: string; site: string; includeLink: boolean; withEmail: number; sent: number; pending: number };
type Tpl = Record<"subject" | "brandLine" | "title" | "tagline" | "greeting" | "intro" | "qrNote" | "imgHelp" | "checkinSteps" | "loginNote" | "footer" | "familyIntro" | "familyTips", string>;
const FIELDS: [keyof Tpl, string, number][] = [
  ["subject", "หัวเรื่องอีเมล", 1], ["brandLine", "ข้อความเล็กบนหัว", 1], ["title", "ชื่องาน", 1], ["tagline", "บรรทัดใต้ชื่องาน", 1],
  ["greeting", "คำทักทาย", 1], ["intro", "ข้อความหลัก", 3], ["qrNote", "ข้อความใต้ภาพ QR", 2], ["imgHelp", "ข้อความเมื่อไม่เห็นภาพ", 2],
  ["checkinSteps", "ขั้นตอน Check-in หน้างาน / กำหนดการ (กล่องเน้นใต้ QR)", 9], ["loginNote", "ข้อความแนะนำเข้าเว็บ", 3], ["footer", "ท้ายอีเมล", 2],
];
// อีเมลรวม (อีเมลเดียวมีหลายคน)
const FAMILY_FIELDS: [keyof Tpl, string, number][] = [
  ["familyIntro", "ข้อความหลัก (อีเมลรวมหลายคน)", 3], ["familyTips", "คำแนะนำสำหรับผู้ปกครอง (หนึ่งบรรทัดต่อหนึ่งข้อ)", 5],
];
type Item = { id: string; name: string; email: string; status: "sent" | "pending" | "failed"; sentAt: string | null; count: number; error: string | null };
const fmt = (iso: string) => new Date(iso).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
type Res = { ok?: boolean; sent: number; failed: number; failures?: { name: string; reason: string }[]; done: boolean; last?: string; error?: string };

/** ส่งอีเมลแจ้งผู้สมัคร: ตั๋วเข้างานพร้อมแล้ว (ลิงก์เว็บ + วิธีล็อกอินรับ QR) */
export default function MailPanel({ groups = [] }: { groups?: { id: string; label: string; color: string }[] }) {
  const [st, setSt] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [testTo, setTestTo] = useState("");
  const [list, setList] = useState<Item[] | null>(null);
  const [showList, setShowList] = useState(false);
  const [filter, setFilter] = useState<"all" | "sent" | "pending" | "failed">("all");
  const [more, setMore] = useState(50);
  const [walkin, setWalkin] = useState(false);
  const [group, setGroup] = useState(groups.length ? "none" : ""); // "none" = ผู้เข้าร่วม (ไม่อยู่กลุ่มใด) · id = กลุ่ม · "" = ทุกคน (ใช้เมื่อยังไม่มีกลุ่มเลย)
  const isGroup = !!group && group !== "none"; // กลุ่มจริง (มีข้อความของตัวเอง)
  const [custom, setCustom] = useState<boolean | undefined>(undefined); // กลุ่มนี้มีข้อความเฉพาะหรือไม่
  const gq = group ? `&group=${group}` : "";
  const gLabel = group === "none" ? "ผู้เข้าร่วม" : groups.find((g) => g.id === group)?.label;
  const [frameH, setFrameH] = useState(640);
  const [tpl, setTpl] = useState<Tpl | null>(null);
  const [defaults, setDefaults] = useState<Tpl | null>(null);
  const [editing, setEditing] = useState(false);
  const [family, setFamily] = useState(false); // ดู/แก้ตัวอย่างอีเมลรวมหลายคน
  const fq = family ? "&family=1" : "";
  const [savingTpl, setSavingTpl] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [preview, setPreview] = useState<{ subject: string; html: string; to: string; forName: string; real: boolean } | null>(null);

  const load = useCallback(async () => {
    const w = (walkin ? "&walkin=1" : "") + gq;
    // ดึงพร้อมกันทั้งหมด ไม่รอทีละอัน
    const [r, l, pv, tp] = await Promise.all([
      fetch(`/api/admin/mail?x=1${w}`), fetch(`/api/admin/mail?list=1${w}`), fetch(`/api/admin/mail/preview?x=1${gq}${fq}`), fetch(`/api/admin/mail/template?x=1${gq}`),
    ]);
    if (r.ok) setSt(await r.json());
    if (l.ok) setList((await l.json()).items);
    if (pv.ok) setPreview(await pv.json());
    if (tp.ok) { const j = await tp.json(); setTpl(j.template); setDefaults(j.defaults); setCustom(j.custom); }
  }, [walkin, gq, fq]);
  useEffect(() => { // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function post(payload: Record<string, unknown>): Promise<Res> {
    const r = await fetch("/api/admin/mail", { method: "POST", body: JSON.stringify({ ...payload, group: group || undefined }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { sent: 0, failed: 0, done: true, error: j.error || "ส่งไม่สำเร็จ" };
    return j;
  }

  /** แก้ข้อความ: ตัวอย่างอัปเดตสดหลังหยุดพิมพ์ครู่หนึ่ง (ยังไม่บันทึกจนกว่าจะกดบันทึก) */
  function edit(k: keyof Tpl, v: string) {
    if (!tpl) return;
    const next = { ...tpl, [k]: v };
    setTpl(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const r = await fetch(`/api/admin/mail/preview?x=1${gq}${fq}`, { method: "POST", body: JSON.stringify({ template: next }) });
      if (r.ok) setPreview(await r.json());
    }, 500);
  }

  async function saveTpl() {
    if (!tpl) return;
    setSavingTpl(true);
    const r = await fetch(`/api/admin/mail/template?x=1${gq}`, { method: "PUT", body: JSON.stringify({ template: tpl }) });
    setSavingTpl(false);
    if (r.ok) { setTpl((await r.json()).template); if (isGroup) setCustom(true); notify("success", "บันทึกข้อความอีเมลแล้ว", group ? `อีเมลที่ส่งให้${isGroup ? "กลุ่ม " : ""}“${gLabel}” จะใช้ข้อความนี้` : "อีเมลที่ส่งต่อจากนี้จะใช้ข้อความใหม่"); }
    else notify("error", "บันทึกไม่สำเร็จ", "กรุณาลองใหม่");
  }

  async function resetTpl() {
    if (!(await confirmDialog(isGroup ? "ใช้ข้อความของผู้เข้าร่วมแทนข้อความของกลุ่มนี้?" : "คืนข้อความอีเมลเป็นค่าเริ่มต้น?", "ข้อความที่แก้ไว้จะหายไป", { okLabel: "คืนค่าเริ่มต้น", danger: true }))) return;
    const r = await fetch(`/api/admin/mail/template?x=1${gq}`, { method: "PUT", body: JSON.stringify({ reset: true }) });
    if (r.ok) { setTpl((await r.json()).template); notify("success", "คืนค่าเริ่มต้นแล้ว"); await load(); }
  }

  async function sendTest() {
    if (!testTo.trim()) return;
    setBusy(true);
    const j = await post({ mode: "test", to: testTo.trim() });
    setBusy(false);
    if (j.error) notify("error", "ส่งอีเมลทดสอบไม่สำเร็จ", j.error);
    else notify("success", "ส่งอีเมลทดสอบแล้ว", `ตรวจกล่องจดหมาย (และสแปม) ของ ${testTo.trim()}`);
  }

  async function sendBulk() {
    const mode = "pending" as const;
    if (!st) return;
    const n = st.pending;
    if (n === 0) { notify("info", "ไม่มีผู้รับ", "ทุกคนได้รับอีเมลแล้ว"); return; }
    const ok = await confirmDialog(
      group ? `ส่งอีเมลให้${isGroup ? "กลุ่ม " : ""}“${gLabel}” ที่ยังไม่ได้รับ?` : "ส่งอีเมลให้ผู้ที่ยังไม่ได้รับ?",
      `จะส่งถึง ${n.toLocaleString("th-TH")} คน${n > 450 ? " (เกินโควตา Gmail ต่อวัน อาจส่งไม่ครบ)" : ""}`,
      { okLabel: "ส่งอีเมล", highlight: `${n.toLocaleString("th-TH")} คน` },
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
      <h2 className="text-[1rem] font-extrabold text-brand md:text-lg">ส่งอีเมลแจ้งผู้สมัคร</h2>

      {groups.length > 0 && (
        <div className="mt-3 rounded-xl border border-line bg-surface-2 p-3">
          <label className="mb-1 block text-[0.875rem] font-bold">ส่งให้</label>
          <select value={group} onChange={(e) => { setGroup(e.target.value); setList(null); setPreview(null); setEditing(false); }} disabled={busy}
            className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-[0.9375rem]">
            <option value="none">ผู้เข้าร่วม (ไม่อยู่กลุ่มใด)</option>
            {groups.map((g) => <option key={g.id} value={g.id}>กลุ่ม {g.label}</option>)}
          </select>
          <p className="mt-1 text-[0.8125rem] leading-snug text-muted">
            {isGroup
              ? `ตัวเลข สถานะการส่ง และข้อความอีเมลด้านล่างเป็นของกลุ่ม “${gLabel}” ${custom ? "(ใช้ข้อความเฉพาะกลุ่ม)" : "(ยังใช้ข้อความของผู้เข้าร่วม — แก้ไขแล้วบันทึกเพื่อแยกเฉพาะกลุ่ม)"} · คนที่อยู่หลายกลุ่มจะได้รับอีเมลของแต่ละกลุ่มแยกกัน`
              : "ผู้เข้าร่วม = คนที่ไม่ได้อยู่กลุ่มใด (เช่น ลงทะเบียนผ่านเว็บ) · แต่ละกลุ่มมีข้อความของตัวเอง เลือกกลุ่มเพื่อส่งและแก้ข้อความของกลุ่มนั้น"}
          </p>
        </div>
      )}

      {/* ตัวอย่างอีเมลที่จะส่ง แสดงเลยไม่ต้องกดปุ่ม */}
      <div className="mt-3 flex gap-2">
        {([[false, "อีเมลคนเดียว"], [true, "อีเมลรวมหลายคน (อีเมลเดียวหลายคน)"]] as const).map(([v, label]) => (
          <button key={label} onClick={() => setFamily(v)} className={`rounded-[10px] border px-3 py-1.5 text-[0.8125rem] font-semibold ${family === v ? "border-brand bg-brand text-white" : "border-line bg-surface"}`}>{label}</button>
        ))}
      </div>
      {family && <p className="mt-1.5 text-[0.8125rem] leading-snug text-muted">ตัวอย่างใช้ชื่อสมมติ 3 คน ระบบส่งฉบับนี้อัตโนมัติเมื่ออีเมลเดียวกันมีผู้เข้าร่วมหลายคน · หัวเรื่อง คำทักทาย และหัว-ท้ายอีเมลใช้ตามอีเมลคนเดียว (แก้ที่แท็บ “อีเมลคนเดียว”) กล่อง “ขั้นตอน Check-in” ก็ใช้ตามอีเมลคนเดียวด้วย แก้เพิ่มได้เฉพาะข้อความหลักและคำแนะนำ · ปุ่มลิงก์ส่วนตัวของแต่ละคนจะแสดงเมื่อเปิดโหมดมีลิงก์ (MAIL_INCLUDE_LINK=1)</p>}
      {preview && (
        <div className="mt-3 overflow-hidden rounded-xl border border-line">
          <div className="border-b border-line bg-surface-2 px-3.5 py-2.5">
            <p className="truncate text-[0.8125rem] text-muted">ถึง: {preview.to}</p>
            <p className="text-[0.875rem] font-bold leading-snug">{preview.subject}</p>
          </div>
          <iframe
            title="ตัวอย่างอีเมล" srcDoc={preview.html} sandbox="allow-same-origin" scrolling="no"
            className="block w-full border-0 bg-surface-2" style={{ height: frameH }}
            onLoad={(e) => { const d = e.currentTarget.contentDocument; if (d) setFrameH(Math.max(420, d.documentElement.scrollHeight)); }}
          />
        </div>
      )}

      {tpl && (
        <div className="mt-3">
          <button onClick={() => setEditing((v) => !v)} className="flex w-full items-center justify-between rounded-xl border border-line bg-surface px-3.5 py-2.5 text-left text-[0.9375rem] font-bold hover:bg-slate-50">
            <span>แก้ไขข้อความอีเมล</span>
            <span className="text-[0.8125rem] font-semibold text-brand">{editing ? "ซ่อน" : "แก้ไข"}</span>
          </button>
          {editing && (
            <div className="mt-3 space-y-3">
              <p className="text-[0.8125rem] leading-snug text-muted">ตัวอย่างด้านบนเปลี่ยนตามที่พิมพ์ ใส่ {family ? <><b className="text-ink">{"{จำนวน}"}</b> <b className="text-ink">{"{อีเมล}"}</b> <b className="text-ink">{"{ชื่อ}"}</b> (ทุกชื่อ)</> : <><b className="text-ink">{"{ชื่อ}"}</b> <b className="text-ink">{"{อีเมล}"}</b> <b className="text-ink">{"{รหัส}"}</b> <b className="text-ink">{"{รอบ}"}</b></>} ในข้อความเพื่อแทนด้วยข้อมูลของแต่ละคน เว้นว่างไว้ = ใช้ข้อความเริ่มต้น</p>
              {!family && <p className="rounded-lg bg-surface-2 px-3 py-2 text-[0.8125rem] leading-relaxed text-muted">ช่อง “ขั้นตอน Check-in” จัดรูปแบบได้: ขึ้นต้นบรรทัดด้วย <b className="text-ink">- </b> = เป็นข้อ · บรรทัดเวลา เช่น <b className="text-ink">13:00–14:30 น.  การแข่งขัน</b> (เว้นวรรค 2 ตัวขึ้นไป) = ตารางกำหนดการ · บรรทัดแรกหลังเว้นบรรทัด = หัวข้อ · ขึ้นต้นว่า <b className="text-ink">หมายเหตุ</b> = ตัวเล็ก · <b className="text-ink">**ข้อความ**</b> = ตัวหนา</p>}
              {(family ? FAMILY_FIELDS : FIELDS).map(([k, label, rows]) => (
                <div key={k}>
                  <label className="lbl">{label}</label>
                  {rows === 1 ? (
                    <input className="field" value={tpl[k]} onChange={(e) => edit(k, e.target.value)} placeholder={defaults?.[k]} />
                  ) : (
                    <textarea className="field !h-auto" rows={rows} value={tpl[k]} onChange={(e) => edit(k, e.target.value)} placeholder={defaults?.[k]} />
                  )}
                </div>
              ))}
              <div className="flex gap-2">
                <button onClick={saveTpl} disabled={savingTpl} className="btn !min-h-11 flex-1 !text-[0.875rem]">{savingTpl ? "กำลังบันทึก..." : "บันทึกข้อความ"}</button>
                <button onClick={resetTpl} className="btn btn-ghost !min-h-11 !px-4 !text-[0.875rem]">{isGroup ? "ใช้ข้อความของผู้เข้าร่วม" : "คืนค่าเริ่มต้น"}</button>
              </div>
            </div>
          )}
        </div>
      )}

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
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[["มีอีเมล", st.withEmail], ["ส่งแล้ว", st.sent], ["ยังไม่ส่ง", st.pending]].map(([k, v]) => (
              <div key={k as string} className="rounded-xl bg-surface-2 p-2.5">
                <p className="text-[0.8125rem] font-semibold text-muted">{k}</p>
                <p className="text-xl font-extrabold">{(v as number).toLocaleString("th-TH")}</p>
              </div>
            ))}
          </div>

          {busy && st.pending > 0 && progress > 0 && (
            <div className="mt-3">
              <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.min(100, (progress / Math.max(1, st.pending)) * 100)}%` }} /></div>
              <p className="mt-1 text-center text-[0.8125rem] text-muted">กำลังส่ง {progress.toLocaleString("th-TH")} / {st.pending.toLocaleString("th-TH")}</p>
            </div>
          )}


          <label className="mt-3 flex cursor-pointer items-center gap-2 text-[0.875rem]">
            <input type="checkbox" checked={walkin} onChange={(e) => setWalkin(e.target.checked)} className="h-4 w-4 accent-[#ff7a00]" />
            <span>รวมผู้ที่ลงทะเบียนหน้างาน (Walk-in) ในการส่งกลุ่ม</span>
          </label>

          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={sendBulk} disabled={busy} className="btn !min-h-11 flex-1 !px-4 !text-[0.875rem]">
              {busy ? "กำลังส่ง..." : `ส่งให้ผู้ที่ยังไม่ได้รับ (${st.pending.toLocaleString("th-TH")})`}
            </button>
          </div>

          <div className="mt-3 flex gap-2">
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
                    <button key={k} onClick={() => { setFilter(k); setMore(50); }} className={`shrink-0 rounded-[10px] border px-3 py-1.5 text-[0.8125rem] font-semibold ${filter === k ? "border-brand bg-brand text-white" : "border-line bg-surface"}`}>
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
                            <p className="truncate text-[0.8125rem] text-muted">{x.email}</p>
                            {x.status === "failed" && x.error && <p className="mt-0.5 text-[0.8125rem] text-red-600">{x.error}</p>}
                          </div>
                          <div className="shrink-0 text-right">
                            <span className={`inline-block rounded-md px-2 py-0.5 text-[0.8125rem] font-bold ${x.status === "sent" ? "bg-emerald-50 text-emerald-700" : x.status === "failed" ? "bg-red-50 text-red-600" : "bg-slate-100 text-slate-500"}`}>
                              {x.status === "sent" ? "ส่งแล้ว" : x.status === "failed" ? "ล้มเหลว" : "ยังไม่ส่ง"}
                            </span>
                            {x.sentAt && <p className="mt-0.5 text-[0.8125rem] text-muted">{fmt(x.sentAt)}{x.count > 1 ? ` · ${x.count} ครั้ง` : ""}</p>}
                          </div>
                        </li>
                      ))}
                    </ul>
                    {rows.length > more && <button onClick={() => setMore((m) => m + 50)} className="mt-2 w-full rounded-xl border border-line bg-surface py-2 text-[0.875rem] font-semibold">ดูเพิ่ม ({rows.length - more})</button>}
                  </>
                );
              })()}
              <p className="mt-2 text-[0.8125rem] leading-snug text-muted">อีเมลที่ส่งออกไปดูได้ที่โฟลเดอร์ “จดหมายที่ส่งแล้ว (Sent)” ของ Gmail ผู้ส่งด้วย เด็กที่ไม่ได้รับ ให้เช็คโฟลเดอร์สแปมก่อน</p>
            </div>
          )}
        </div>
      )}

    </section>
  );
}
