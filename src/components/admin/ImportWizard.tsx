"use client";
import { useMemo, useState } from "react";
import { parseTable } from "@/lib/csv";
import { emailKey } from "@/lib/email";
import { detect, EMAIL_RE, FIELDS, type FieldKey } from "@/lib/importMap";
import { slotDisplay } from "@/lib/slot";
import Icon from "./Icon";

const CHUNK = 100;

type Mapped = { i: number; name: string; email: string; phone: string; province: string; school: string; level: string; grade: string; slot: string; form: Record<string, string>; error?: string };
type Result = { created: number; updated: number; unchanged: number; errors: { i?: number; reason: string }[] };

export default function ImportWizard() {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [map, setMap] = useState<Record<FieldKey, number> | null>(null);
  const [keepExtra, setKeepExtra] = useState(true);
  const [updateExisting, setUpdateExisting] = useState(true);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [fail, setFail] = useState("");

  const table = useMemo(() => (text.trim() ? parseTable(text) : []), [text]);
  const headers = useMemo(() => table[0] ?? [], [table]);
  const body = useMemo(() => table.slice(1), [table]);
  const m = map ?? (headers.length ? detect(headers) : null);

  const { rows, invalid, dups } = useMemo(() => {
    if (!m) return { rows: [] as Mapped[], invalid: [] as Mapped[], dups: 0 };
    const mapped: Mapped[] = body.map((r, idx) => {
      const g = (k: FieldKey) => (m[k] >= 0 ? (r[m[k]] ?? "").trim() : "");
      const mappedCols = new Set(Object.values(m).filter((v) => v >= 0));
      const form: Record<string, string> = {};
      if (keepExtra) {
        headers.forEach((h, c) => {
          const v = (r[c] ?? "").trim();
          if (!mappedCols.has(c) && v && h.trim()) form[h.trim().slice(0, 100)] = v.slice(0, 300);
        });
      }
      const name = [g("name"), g("lastName")].filter(Boolean).join(" ").trim();
      const email = g("email").toLowerCase();
      let error: string | undefined;
      if (!name) error = "ไม่มีชื่อ";
      else if (!email) error = "ไม่มีอีเมล";
      else if (!EMAIL_RE.test(email)) error = "อีเมลไม่ถูกต้อง";
      return { i: idx + 2, name, email, phone: g("phone"), province: g("province"), school: g("school"), level: g("level"), grade: g("grade"), slot: g("slot"), form, error };
    });
    const ok = new Map<string, Mapped>();
    let d = 0;
    for (const r of mapped) {
      if (r.error) continue;
      const k = emailKey(r.email);
      if (ok.has(k)) d++;
      ok.set(k, r); // อีเมลซ้ำในไฟล์: แถวหลังชนะ
    }
    return { rows: [...ok.values()], invalid: mapped.filter((r) => r.error), dups: d };
  }, [body, headers, m, keepExtra]);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setFileName(f.name); setResult(null); setFail(""); setMap(null);
    setText(await f.text());
  }

  function reset() {
    setText(""); setFileName(""); setMap(null); setResult(null); setFail(""); setProgress(0);
  }

  async function run() {
    setRunning(true); setResult(null); setFail(""); setProgress(0);
    const total: Result = { created: 0, updated: 0, unchanged: 0, errors: [] };
    try {
      for (let s = 0; s < rows.length; s += CHUNK) {
        const chunk = rows.slice(s, s + CHUNK);
        const r = await fetch("/api/import", { method: "POST", body: JSON.stringify({ rows: chunk, updateExisting }) });
        if (!r.ok) throw new Error(r.status === 401 ? "หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบใหม่" : "นำเข้าไม่สำเร็จ กรุณาลองใหม่");
        const j: Result = await r.json();
        total.created += j.created; total.updated += j.updated; total.unchanged += j.unchanged; total.errors.push(...j.errors);
        setProgress(Math.min(s + CHUNK, rows.length));
      }
      setResult(total);
    } catch (e) {
      setFail(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
      setResult(total);
    }
    setRunning(false);
  }

  const sel = (key: FieldKey) => (
    <select
      className="field" value={m ? m[key] : -1}
      onChange={(e) => setMap({ ...(m as Record<FieldKey, number>), [key]: Number(e.target.value) })}
    >
      <option value={-1}>— ไม่ใช้ —</option>
      {headers.map((h, i) => <option key={i} value={i}>{h || `(คอลัมน์ ${i + 1})`}</option>)}
    </select>
  );

  const step = "mb-3 flex items-center gap-3 text-[17px] font-extrabold";
  const num = "grid h-7 w-7 place-items-center rounded-full bg-brand text-[13px] text-white";

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      {/* 1. เลือกไฟล์ */}
      <section className="card p-5 md:p-6">
        <h2 className={step}><span className={num}>1</span> เลือกข้อมูลจาก Google Form</h2>
        <ol className="mb-4 list-decimal space-y-1 pl-5 text-[14px] text-muted">
          <li>เปิด Google Form → แท็บ <b className="text-ink">คำตอบ</b> → กด <b className="text-ink">ดูในชีต</b></li>
          <li>ในชีต เลือก <b className="text-ink">ไฟล์ → ดาวน์โหลด → ค่าที่คั่นด้วยจุลภาค (.csv)</b> แล้วอัปโหลดที่นี่ หรือเลือกทั้งตาราง คัดลอก แล้ววางด้านล่าง</li>
        </ol>
        <div className="flex flex-wrap items-center gap-3">
          <label className="btn cursor-pointer">
            <Icon name="upload" size={18} /> เลือกไฟล์ CSV
            <input type="file" accept=".csv,.tsv,.txt,text/csv" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          {fileName && <span className="text-[14px] text-muted">{fileName}</span>}
          {text && <button onClick={reset} className="text-[14px] font-semibold text-red-600 underline">เริ่มใหม่</button>}
        </div>
        {!fileName && (
          <textarea
            className="field mt-4 !h-32 resize-y py-3 font-mono !text-[13px]" placeholder="หรือวางข้อมูลที่คัดลอกจาก Google Sheets ตรงนี้ (รวมแถวหัวตาราง)"
            value={text} onChange={(e) => { setText(e.target.value); setResult(null); setMap(null); }}
          />
        )}
      </section>

      {m && headers.length > 0 && (
        <>
          {/* 2. จับคู่คอลัมน์ */}
          <section className="card p-5 md:p-6">
            <h2 className={step}><span className={num}>2</span> จับคู่คอลัมน์</h2>
            <p className="mb-4 text-[14px] text-muted">ระบบเลือกให้อัตโนมัติจากชื่อหัวคอลัมน์ ตรวจสอบและแก้ได้ (ต้องมี <b className="text-ink">ชื่อ</b> และ <b className="text-ink">อีเมล</b>)</p>
            <div className="grid gap-4 md:grid-cols-2">
              {FIELDS.map((f) => (
                <div key={f.key}>
                  <label className="lbl">{f.label}{f.required ? " *" : ""}</label>
                  {sel(f.key)}
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-2 text-[13px] font-semibold">
              <span className="rounded-md bg-page px-3 py-1.5">ทั้งหมด {body.length.toLocaleString("th-TH")} แถว</span>
              <span className="rounded-md bg-emerald-100 px-3 py-1.5 text-emerald-700">พร้อมนำเข้า {rows.length.toLocaleString("th-TH")} คน</span>
              {dups > 0 && <span className="rounded-md bg-amber-100 px-3 py-1.5 text-amber-700">อีเมลซ้ำในไฟล์ {dups} (ใช้แถวล่าสุด)</span>}
              {invalid.length > 0 && <span className="rounded-md bg-red-100 px-3 py-1.5 text-red-700">ข้าม {invalid.length} แถว (ข้อมูลไม่ครบ)</span>}
            </div>

            {rows.length > 0 && (
              <div className="mt-4 overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-[#f8fafc] text-muted">
                    <tr><th className="px-3 py-2.5">ชื่อ</th><th className="px-3 py-2.5">อีเมล</th><th className="px-3 py-2.5">เบอร์</th><th className="px-3 py-2.5">โรงเรียน</th><th className="px-3 py-2.5">ระดับ</th><th className="px-3 py-2.5">รอบเวลา</th></tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 5).map((r) => (
                      <tr key={r.i} className="border-t border-line">
                        <td className="px-3 py-2.5 font-semibold">{r.name}</td><td className="px-3 py-2.5">{r.email}</td>
                        <td className="px-3 py-2.5">{r.phone || "-"}</td><td className="px-3 py-2.5">{[r.school, r.province && `(${r.province})`].filter(Boolean).join(" ") || "-"}</td>
                        <td className="px-3 py-2.5">{[r.level, r.grade].filter(Boolean).join(" ") || "-"}</td>
                        <td className="px-3 py-2.5">{r.slot ? slotDisplay(r.slot) : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {rows.length > 5 && <p className="border-t border-line px-3 py-2 text-[12px] text-muted">แสดง 5 จาก {rows.length.toLocaleString("th-TH")} คน</p>}
              </div>
            )}
            {invalid.length > 0 && (
              <details className="mt-3 text-[13px] text-muted">
                <summary className="cursor-pointer font-semibold text-red-600">ดูแถวที่ถูกข้าม</summary>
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
            <div className="space-y-3 text-[14px]">
              <label className="flex items-start gap-3">
                <input type="checkbox" className="mt-1 h-5 w-5 accent-[#f15a24]" checked={updateExisting} onChange={(e) => setUpdateExisting(e.target.checked)} />
                <span>อัปเดตข้อมูลของคนที่มีอยู่แล้ว (อีเมลเดียวกัน) <span className="text-muted">— รหัส QR เดิมไม่เปลี่ยน ปิดไว้ถ้าต้องการข้ามคนที่มีอยู่</span></span>
              </label>
              <label className="flex items-start gap-3">
                <input type="checkbox" className="mt-1 h-5 w-5 accent-[#f15a24]" checked={keepExtra} onChange={(e) => setKeepExtra(e.target.checked)} />
                <span>เก็บคอลัมน์อื่นๆ ในฟอร์มไว้เป็นข้อมูลเสริม <span className="text-muted">— เช่น คำตอบข้ออื่น ใช้ดูหรือส่งออกภายหลัง</span></span>
              </label>
            </div>
            <button onClick={run} disabled={running || rows.length === 0} className="btn mt-5 w-full md:w-auto md:min-w-64">
              {running ? `กำลังนำเข้า... ${progress}/${rows.length}` : `นำเข้า ${rows.length.toLocaleString("th-TH")} คน`}
            </button>
            {running && (
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-page">
                <div className="bg-brand-gradient h-full rounded-full transition-all" style={{ width: `${rows.length ? (progress / rows.length) * 100 : 0}%` }} />
              </div>
            )}
            {fail && <p className="mt-3 text-[14px] font-semibold text-red-600">{fail}</p>}

            {result && (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="font-bold text-emerald-800">{fail ? "นำเข้าบางส่วนแล้ว" : "นำเข้าเสร็จแล้ว"}</p>
                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-[14px]">
                  <span>สร้างใหม่ <b>{result.created}</b> คน</span>
                  <span>อัปเดต <b>{result.updated}</b> คน</span>
                  {result.unchanged > 0 && <span>ข้าม (มีอยู่แล้ว) <b>{result.unchanged}</b> คน</span>}
                  {result.errors.length > 0 && <span className="text-red-600">ผิดพลาด <b>{result.errors.length}</b></span>}
                </div>
                {result.errors.length > 0 && (
                  <ul className="mt-2 text-[13px] text-red-700">
                    {result.errors.slice(0, 10).map((e, i) => <li key={i}>{e.i ? `แถว ${e.i}: ` : ""}{e.reason}</li>)}
                  </ul>
                )}
                <a href="/participants" className="mt-3 inline-block text-[14px] font-bold text-brand underline">ไปที่รายชื่อ / เช็คอิน →</a>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
