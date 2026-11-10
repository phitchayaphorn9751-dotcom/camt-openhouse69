"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { cleanText, parseTable } from "@/lib/csv";
import { personKey } from "@/lib/email";
import { detect, EMAIL_RE, FIELDS, type FieldKey } from "@/lib/importMap";
import { slotDisplay } from "@/lib/slot";
import Icon from "./Icon";
import { notify } from "@/lib/toast";

const CHUNK = 100;
const PAGE = 100;

type Mapped = { i: number; name: string; email: string; phone: string; province: string; school: string; level: string; grade: string; slot: string; group: string; form: Record<string, string>; error?: string };
type Status = "created" | "updated" | "unchanged" | "error" | "invalid";
type Item = { i?: number; status: "created" | "updated" | "unchanged" | "error"; code?: string; reason?: string; groups?: string[] };
type Result = { created: number; updated: number; unchanged: number; errors: { i?: number; reason: string }[]; items: Item[]; grouped?: number };

const STATUS: Record<Status, { label: string; cls: string }> = {
  created: { label: "สร้างใหม่", cls: "bg-emerald-100 text-emerald-700" },
  updated: { label: "อัปเดต", cls: "bg-sky-100 text-sky-700" },
  unchanged: { label: "ข้าม (มีอยู่แล้ว)", cls: "bg-gray-100 text-gray-600" },
  error: { label: "ผิดพลาด", cls: "bg-red-100 text-red-700" },
  invalid: { label: "ข้อมูลไม่ครบ", cls: "bg-amber-100 text-amber-700" },
};

/** นำเข้าผู้สมัครจากไฟล์ CSV ของ Google Form: แนบไฟล์ → ดูข้อมูลในไฟล์ → จับคู่คอลัมน์ → นำเข้า → ดูข้อมูลที่นำเข้า */
export default function ImportWizard() {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [map, setMap] = useState<Record<FieldKey, number> | null>(null);
  const [updateExisting, setUpdateExisting] = useState(true);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [fail, setFail] = useState("");
  const [showRaw, setShowRaw] = useState(PAGE);
  const [showRes, setShowRes] = useState(PAGE);
  const [resFilter, setResFilter] = useState<"all" | Status>("all");
  const [drag, setDrag] = useState(false);
  const [groups, setGroups] = useState<{ id: string; label: string; color: string }[]>([]);
  const [groupSel, setGroupSel] = useState(""); // "" = ไม่จัดกลุ่ม · "__new" = สร้างกลุ่มใหม่ · อื่นๆ = id กลุ่ม
  const [newGroup, setNewGroup] = useState("");
  useEffect(() => {
    fetch("/api/admin/groups").then((r) => (r.ok ? r.json() : null)).then((j) => { if (j?.groups) setGroups(j.groups); }).catch(() => {});
  }, []);
  const input = useRef<HTMLInputElement>(null);

  const table = useMemo(() => (text.trim() ? parseTable(text) : []), [text]);
  const headers = useMemo(() => table[0] ?? [], [table]);
  const body = useMemo(() => table.slice(1), [table]);
  const m = map ?? (headers.length ? detect(headers) : null);

  const { rows, invalid, dups } = useMemo(() => {
    if (!m) return { rows: [] as Mapped[], invalid: [] as Mapped[], dups: 0 };
    const mappedCols = new Set(Object.values(m).filter((v) => v >= 0));
    const mapped: Mapped[] = body.map((r, idx) => {
      const g = (k: FieldKey) => (m[k] >= 0 ? cleanText(r[m[k]] ?? "") : "");
      const form: Record<string, string> = {};
      // คอลัมน์ที่ไม่ได้จับคู่เก็บไว้เป็นข้อมูลเสริมเสมอ
      headers.forEach((h, c) => {
        const v = cleanText(r[c] ?? "");
        if (!mappedCols.has(c) && v && h.trim()) form[h.trim().slice(0, 100)] = v.slice(0, 300);
      });
      const name = [g("name"), g("lastName")].filter(Boolean).join(" ").trim();
      const email = g("email").toLowerCase();
      let error: string | undefined;
      if (!name) error = "ไม่มีชื่อ";
      else if (!email) error = "ไม่มีอีเมล";
      else if (!EMAIL_RE.test(email)) error = "อีเมลไม่ถูกต้อง";
      return { i: idx + 2, name, email, phone: g("phone"), province: g("province"), school: g("school"), level: g("level"), grade: g("grade"), slot: g("slot"), group: g("group"), form, error };
    });
    const ok = new Map<string, Mapped>();
    let d = 0;
    for (const r of mapped) {
      if (r.error) continue;
      const k = personKey(r.email, r.name);
      if (ok.has(k)) d++;
      ok.set(k, r); // อีเมลและชื่อซ้ำกันในไฟล์: แถวหลังชนะ (อีเมลเดียวชื่อต่างกัน = คนละคน)
    }
    return { rows: [...ok.values()], invalid: mapped.filter((r) => r.error), dups: d };
  }, [body, headers, m]);

  // คอลัมน์ในไฟล์ → ชื่อฟิลด์ที่จับคู่ (ใช้ไฮไลต์หัวตาราง)
  const colLabel = useMemo(() => {
    const o: Record<number, string> = {};
    if (m) for (const f of FIELDS) if (m[f.key] >= 0) o[m[f.key]] = f.label.replace(/ \(.*\)/, "");
    return o;
  }, [m]);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setFileName(f.name); setResult(null); setFail(""); setMap(null); setProgress(0); setShowRaw(PAGE); setShowRes(PAGE); setResFilter("all");
    setText(await f.text());
  }

  function reset() {
    setText(""); setFileName(""); setMap(null); setResult(null); setFail(""); setProgress(0);
    if (input.current) input.current.value = "";
  }

  async function run() {
    setRunning(true); setResult(null); setFail(""); setProgress(0); setShowRes(PAGE); setResFilter("all");
    const total: Result = { created: 0, updated: 0, unchanged: 0, errors: [], items: [] };
    try {
      for (let s = 0; s < rows.length; s += CHUNK) {
        const chunk = rows.slice(s, s + CHUNK);
        const gBody = groupSel === "__new" ? { groupName: newGroup.trim() } : groupSel ? { groupId: groupSel } : {};
        const r = await fetch("/api/import", { method: "POST", body: JSON.stringify({ rows: chunk, updateExisting, ...gBody }) });
        if (!r.ok) { const e = await r.json().catch(() => null); if (e?.error) throw new Error(e.error); }
        if (!r.ok) throw new Error(r.status === 401 ? "หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบใหม่" : "นำเข้าไม่สำเร็จ กรุณาลองใหม่");
        const j: Result = await r.json();
        total.created += j.created; total.updated += j.updated; total.unchanged += j.unchanged;
        total.errors.push(...j.errors); total.items.push(...j.items);
        setProgress(Math.min(s + CHUNK, rows.length));
      }
    } catch (e) {
      setFail(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
      notify("error", "นำเข้าไม่สมบูรณ์", e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    }
    if (total.created + total.updated + total.unchanged + total.errors.length > 0)
      notify(total.errors.length ? "warn" : "success", "นำเข้าข้อมูลเสร็จแล้ว", `สร้างใหม่ ${total.created} · อัปเดต ${total.updated} · ข้าม ${total.unchanged}${total.errors.length ? ` · ผิดพลาด ${total.errors.length}` : ""}`);
    setResult(total);
    setRunning(false);
  }

  // ข้อมูลที่นำเข้า: รวมผลของแต่ละแถวกับข้อมูลที่จับคู่แล้ว
  const resRows = useMemo(() => {
    if (!result) return [];
    const byI = new Map(result.items.map((it) => [it.i, it]));
    const out: { r: Mapped; status: Status; code?: string; reason?: string; groups?: string[] }[] = [];
    for (const r of rows) {
      const it = byI.get(r.i);
      out.push({ r, status: it?.status ?? "error", code: it?.code, groups: it?.groups, reason: it?.reason ?? (it ? undefined : "ไม่ได้รับผลตอบกลับ") });
    }
    for (const r of invalid) out.push({ r, status: "invalid", reason: r.error });
    return out.sort((a, b) => a.r.i - b.r.i);
  }, [result, rows, invalid]);

  const counts = useMemo(() => {
    const c: Record<Status, number> = { created: 0, updated: 0, unchanged: 0, error: 0, invalid: 0 };
    for (const x of resRows) c[x.status]++;
    return c;
  }, [resRows]);
  const shownRes = resFilter === "all" ? resRows : resRows.filter((x) => x.status === resFilter);

  const sel = (key: FieldKey) => (
    <select className="field" value={m ? m[key] : -1} onChange={(e) => setMap({ ...(m as Record<FieldKey, number>), [key]: Number(e.target.value) })}>
      <option value={-1}>— ไม่ใช้ —</option>
      {headers.map((h, i) => <option key={i} value={i}>{h || `(คอลัมน์ ${i + 1})`}</option>)}
    </select>
  );

  const step = "mb-3 flex items-center gap-3 text-[1.0625rem] font-extrabold";
  const num = "grid h-7 w-7 place-items-center rounded-full bg-brand text-[0.8125rem] text-white";
  const th = "whitespace-nowrap px-3 py-2.5 text-left font-semibold";
  const td = "px-3 py-2.5";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      {/* 1. แนบไฟล์ */}
      <section className="card p-5 md:p-6">
        <h2 className={step}><span className={num}>1</span> แนบไฟล์จาก Google Form</h2>
        <ol className="mb-4 list-decimal space-y-1 pl-5 text-[0.875rem] text-muted">
          <li>เปิด Google Form → แท็บ <b className="text-ink">คำตอบ</b> → กด <b className="text-ink">ดูในชีต</b></li>
          <li>ในชีต เลือก <b className="text-ink">ไฟล์ → ดาวน์โหลด → ค่าที่คั่นด้วยจุลภาค (.csv)</b> แล้วแนบไฟล์ที่ได้ด้านล่าง</li>
        </ol>
        <label
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files?.[0]); }}
          className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${drag ? "border-brand bg-orange-50" : "border-[#d5dbe6] bg-[#f9fafc] hover:border-brand"}`}
        >
          <Icon name="upload" size={30} className="text-brand" />
          {fileName ? (
            <>
              <span className="font-bold">{fileName}</span>
              <span className="text-[0.8125rem] text-muted">กดเพื่อเลือกไฟล์อื่น หรือ <button type="button" onClick={(e) => { e.preventDefault(); reset(); }} className="font-semibold text-red-600 underline">ล้างไฟล์</button></span>
            </>
          ) : (
            <>
              <span className="font-bold">คลิกเพื่อเลือกไฟล์ CSV หรือลากไฟล์มาวางที่นี่</span>
              <span className="text-[0.8125rem] text-muted">รองรับไฟล์ .csv จาก Google Sheets</span>
            </>
          )}
          <input ref={input} type="file" accept=".csv,.tsv,.txt,text/csv" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
      </section>

      {m && headers.length > 0 && (
        <>
          {/* ข้อมูลในไฟล์ที่แนบ */}
          <section className="card p-5 md:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[1.0625rem] font-extrabold">ข้อมูลในไฟล์ที่แนบ</h2>
              <span className="text-[0.8125rem] text-muted">{body.length.toLocaleString("th-TH")} แถว · {headers.length} คอลัมน์</span>
            </div>
            <div className="max-h-[26rem] overflow-auto rounded-xl border border-line">
              <table className="w-full text-[0.8125rem]">
                <thead className="sticky top-0 z-10 bg-surface-2 text-muted">
                  <tr>
                    <th className={th}>#</th>
                    {headers.map((h, c) => (
                      <th key={c} className={th}>
                        {h || `(คอลัมน์ ${c + 1})`}
                        {colLabel[c] && <div className="mt-0.5 text-[0.8125rem] font-bold text-brand">→ {colLabel[c]}</div>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {body.slice(0, showRaw).map((r, ri) => (
                    <tr key={ri} className="border-t border-line align-top">
                      <td className={`${td} text-muted`}>{ri + 2}</td>
                      {headers.map((_, c) => <td key={c} className={`${td} max-w-64 break-words`}>{r[c] ?? ""}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {body.length > showRaw && (
              <button onClick={() => setShowRaw((v) => v + PAGE)} className="mt-3 text-[0.875rem] font-bold text-brand underline">
                แสดงเพิ่ม (แสดงแล้ว {showRaw.toLocaleString("th-TH")} จาก {body.length.toLocaleString("th-TH")} แถว)
              </button>
            )}
          </section>

          {/* 2. จับคู่คอลัมน์ */}
          <section className="card p-5 md:p-6">
            <h2 className={step}><span className={num}>2</span> จับคู่คอลัมน์</h2>
            <p className="mb-4 text-[0.875rem] text-muted">ระบบเลือกให้อัตโนมัติจากชื่อหัวคอลัมน์ ตรวจสอบและแก้ได้ (ต้องมี <b className="text-ink">ชื่อ</b> และ <b className="text-ink">อีเมล</b>)</p>
            <div className="grid gap-4 md:grid-cols-2">
              {FIELDS.map((f) => (
                <div key={f.key}>
                  <label className="lbl">{f.label}{f.required ? " *" : ""}</label>
                  {sel(f.key)}
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-2 text-[0.8125rem] font-semibold">
              <span className="rounded-md bg-page px-3 py-1.5">ทั้งหมด {body.length.toLocaleString("th-TH")} แถว</span>
              <span className="rounded-md bg-emerald-100 px-3 py-1.5 text-emerald-700">พร้อมนำเข้า {rows.length.toLocaleString("th-TH")} คน</span>
              {dups > 0 && <span className="rounded-md bg-amber-100 px-3 py-1.5 text-amber-700">แถวซ้ำ (อีเมลและชื่อเหมือนกัน) {dups} (ใช้แถวล่าสุด) · อีเมลเดียวกันแต่ชื่อต่างกันนับเป็นคนละคน</span>}
              {invalid.length > 0 && <span className="rounded-md bg-red-100 px-3 py-1.5 text-red-700">ข้าม {invalid.length} แถว (ข้อมูลไม่ครบ)</span>}
            </div>
            {invalid.length > 0 && (
              <details className="mt-3 text-[0.8125rem] text-muted">
                <summary className="cursor-pointer font-semibold text-red-600">ดูแถวที่จะถูกข้าม</summary>
                <ul className="mt-2 space-y-0.5">
                  {invalid.slice(0, 20).map((r) => <li key={r.i}>แถว {r.i}: {r.error}{r.name ? ` (${r.name})` : ""}</li>)}
                  {invalid.length > 20 && <li>…และอีก {invalid.length - 20} แถว</li>}
                </ul>
              </details>
            )}
          </section>

          {/* 3. นำเข้า */}
          <section className="card p-5 md:p-6">
            <h2 className={step}><span className={num}>3</span> นำเข้า</h2>
            <div className="space-y-3 text-[0.875rem]">
              <div className="rounded-xl border border-line bg-surface-2 p-3">
                <label className="mb-1 block font-bold">นำเข้าเป็นกลุ่ม</label>
                <select value={groupSel} onChange={(e) => setGroupSel(e.target.value)} className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 md:w-auto md:min-w-64">
                  <option value="">ผู้เข้าร่วม</option>
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
                  <option value="__new">+ สร้างกลุ่มใหม่…</option>
                </select>
                {groupSel === "__new" && (
                  <input value={newGroup} onChange={(e) => setNewGroup(e.target.value)} maxLength={60} placeholder="ชื่อกลุ่มใหม่"
                    className="mt-2 block min-h-11 w-full rounded-lg border border-line bg-surface px-3 md:w-64" />
                )}
                {(groupSel !== "" || (m && m.group >= 0)) && (
                  <p className="mt-1 text-muted">{groupSel !== "" ? "คนที่มีอยู่แล้วจะถูกเพิ่มเข้ากลุ่มนี้ด้วย (คนเดียวอยู่ได้หลายกลุ่ม)" : ""}{m && m.group >= 0 ? `${groupSel !== "" ? " · " : ""}คอลัมน์ “กลุ่ม” ในไฟล์จะถูกใช้จัดกลุ่มรายแถว` : ""}</p>
                )}
              </div>
              <label className="flex items-start gap-3">
                <input type="checkbox" className="mt-1 h-5 w-5 accent-[#ff7a00]" checked={updateExisting} onChange={(e) => setUpdateExisting(e.target.checked)} />
                <span>อัปเดตข้อมูลของคนที่มีอยู่แล้ว (อีเมลเดียวกัน) <span className="text-muted">— รหัส QR เดิมไม่เปลี่ยน ปิดไว้ถ้าต้องการข้ามคนที่มีอยู่</span></span>
              </label>
            </div>
            <button onClick={run} disabled={running || rows.length === 0 || (groupSel === "__new" && !newGroup.trim())} className="btn mt-5 w-full md:w-auto md:min-w-64">
              {running ? `กำลังนำเข้า... ${progress}/${rows.length}` : `นำเข้า ${rows.length.toLocaleString("th-TH")} คน`}
            </button>
            {running && (
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-page">
                <div className="bg-brand-gradient h-full rounded-full transition-all" style={{ width: `${rows.length ? (progress / rows.length) * 100 : 0}%` }} />
              </div>
            )}
            {fail && <p className="mt-3 text-[0.875rem] font-semibold text-red-600">{fail}</p>}
          </section>
        </>
      )}

      {/* ข้อมูลที่นำเข้า */}
      {result && (
        <section className="card p-5 md:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[1.0625rem] font-extrabold">{fail ? "ข้อมูลที่นำเข้า (นำเข้าบางส่วน)" : "ข้อมูลที่นำเข้า"}</h2>
            <a href="/participants" className="text-[0.875rem] font-bold text-brand underline">ไปที่รายชื่อ / เช็คอิน →</a>
          </div>
          <div className="mb-3 flex flex-wrap gap-2 text-[0.8125rem] font-semibold">
            {([["all", "ทั้งหมด", resRows.length], ["created", "สร้างใหม่", counts.created], ["updated", "อัปเดต", counts.updated], ["unchanged", "ข้าม (มีอยู่แล้ว)", counts.unchanged], ["error", "ผิดพลาด", counts.error], ["invalid", "ข้อมูลไม่ครบ", counts.invalid]] as const)
              .filter(([k, , n]) => k === "all" || n > 0)
              .map(([k, label, n]) => (
                <button key={k} onClick={() => { setResFilter(k); setShowRes(PAGE); }}
                  className={`rounded-[10px] border px-3.5 py-1.5 ${resFilter === k ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink"}`}>
                  {label} {n.toLocaleString("th-TH")}
                </button>
              ))}
          </div>
          <div className="max-h-[30rem] overflow-auto rounded-xl border border-line">
            <table className="w-full text-[0.8125rem]">
              <thead className="sticky top-0 z-10 bg-surface-2 text-muted">
                <tr>
                  <th className={th}>แถว</th><th className={th}>สถานะ</th><th className={th}>ชื่อ-นามสกุล</th><th className={th}>อีเมล</th>
                  <th className={th}>เบอร์</th><th className={th}>โรงเรียน</th><th className={th}>รอบเวลา</th><th className={th}>กลุ่ม</th><th className={th}>รหัส</th>
                </tr>
              </thead>
              <tbody>
                {shownRes.slice(0, showRes).map(({ r, status, code, reason, groups: gs }) => (
                  <tr key={r.i} className="border-t border-line align-top">
                    <td className={`${td} text-muted`}>{r.i}</td>
                    <td className={td}>
                      <span className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[0.8125rem] font-bold ${STATUS[status].cls}`}>{STATUS[status].label}</span>
                      {reason && <div className="mt-1 text-[0.8125rem] text-red-600">{reason}</div>}
                    </td>
                    <td className={`${td} font-semibold`}>{r.name || "-"}</td>
                    <td className={`${td} whitespace-nowrap`}>{r.email || "-"}</td>
                    <td className={td}>{r.phone || "-"}</td>
                    <td className={td}>{[r.school, r.province && `(${r.province})`].filter(Boolean).join(" ") || "-"}</td>
                    <td className={`${td} whitespace-nowrap`}>{r.slot ? slotDisplay(r.slot) : "-"}</td>
                    <td className={td}>{gs?.length ? gs.join(", ") : "-"}</td>
                    <td className={`${td} whitespace-nowrap font-mono`}>{code ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {shownRes.length > showRes && (
            <button onClick={() => setShowRes((v) => v + PAGE)} className="mt-3 text-[0.875rem] font-bold text-brand underline">
              แสดงเพิ่ม (แสดงแล้ว {showRes.toLocaleString("th-TH")} จาก {shownRes.length.toLocaleString("th-TH")} แถว)
            </button>
          )}
        </section>
      )}
    </div>
  );
}
