"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import ProvinceAutocomplete from "./ProvinceAutocomplete";
import SchoolAutocomplete from "./SchoolAutocomplete";
import { GRADES as GradeS } from "@/lib/grades";
import { BRANCHES } from "@/lib/queue";
import { SLOT_OPTIONS, slotDisplay } from "@/lib/slot";
import { notify } from "@/lib/toast";

const DRAFT = "oh_register_draft";
type Draft = { name: string; phone: string; province: string; school: string; level: string; grade: string; interests: string[]; slot: string };
const EMPTY: Draft = { name: "", phone: "", province: "", school: "", level: "", grade: "", interests: [], slot: "" };
const STEPS = ["ข้อมูลของคุณ", "การศึกษา", "ความสนใจ"]; // แสดงผลผ่าน t()

const phoneOk = (v: string) => /^[0-9+\-\s]{9,15}$/.test(v.trim());

/** ฟอร์มลงทะเบียนแบบ 3 ขั้น (มือถือ): ข้อมูลส่วนตัว → การศึกษา → สาขาที่สนใจ + รอบเวลา · บันทึกร่างอัตโนมัติ */
export default function RegisterForm({ email, provinces, googleName = "" }: { email: string; provinces: string[]; googleName?: string }) {
  const router = useRouter();
  const { t, lang } = useLang();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>({ ...EMPTY, name: googleName });
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [tried, setTried] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot

  // เรียกร่างที่กรอกค้างไว้ (กันข้อมูลหายเมื่อเผลอปิดหน้า)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setD((cur) => ({ ...cur, ...JSON.parse(raw), name: JSON.parse(raw).name || cur.name }));
    } catch { /* ไม่มี storage */ }
  }, []);
  useEffect(() => { try { localStorage.setItem(DRAFT, JSON.stringify(d)); } catch { /* ไม่มี storage */ } }, [d]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((c) => ({ ...c, [k]: v }));
  const grades = GradeS[d.level] ?? [];

  const missing = (i: number): string => {
    if (i === 0) return d.name.trim().length < 2 ? t("กรุณากรอกชื่อ-นามสกุล") : !phoneOk(d.phone) ? t("กรุณากรอกเบอร์โทรให้ถูกต้อง") : "";
    if (i === 1) return !d.province ? t("กรุณาเลือกจังหวัด") : d.school.trim().length < 2 ? t("กรุณาเลือกโรงเรียน") : !d.level ? t("กรุณาเลือกระดับชั้น") : grades.length && !d.grade ? t("กรุณาเลือกชั้น/ปี") : "";
    return !d.slot ? t("กรุณาเลือกรอบเวลาเยี่ยมชม") : !consent ? t("กรุณายอมรับการเก็บข้อมูล") : "";
  };

  function next() {
    const m = missing(step);
    setTried(true);
    if (m) { setErr(m); return; }
    setErr(""); setTried(false); setStep((s) => s + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit() {
    const m = missing(2);
    setTried(true);
    if (m) { setErr(m); return; }
    setBusy(true); setErr("");
    const r = await fetch("/api/register", {
      method: "POST",
      body: JSON.stringify({ name: d.name, phone: d.phone, province: d.province, school: d.school, level: d.level, grade: d.grade, slot: d.slot, interests: d.interests, consent, website }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ? t(j.error) : t("เกิดข้อผิดพลาด")); notify("error", t("ลงทะเบียนไม่สำเร็จ"), j.error ? t(j.error) : t("เกิดข้อผิดพลาด")); setBusy(false); return; }
    try { localStorage.removeItem(DRAFT); } catch { /* ไม่มี storage */ }
    notify("success", t("ลงทะเบียนสำเร็จ"), t("รับตั๋ว QR ของคุณแล้ว"));
    router.replace("/my");
    router.refresh();
  }

  const bad = (cond: boolean) => (tried && cond ? { borderColor: "#dc2626" } : undefined);

  return (
    <div className="card overflow-hidden">
      {/* แถบความคืบหน้า */}
      <div className="flex items-center gap-2 border-b border-line bg-orange-50/60 px-4 py-3">
        {STEPS.map((label, i) => (
          <div key={label} className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="h-1.5 rounded-full" style={{ background: i <= step ? "linear-gradient(90deg,#ff7a00,#ff5500)" : "#e6e0ea" }} />
            <span className={`truncate text-[0.75rem] ${i === step ? "font-extrabold text-brand" : "text-muted"}`}>{i + 1}. {t(label)}</span>
          </div>
        ))}
      </div>

      <div className="space-y-4 p-5">
        {step === 0 && (
          <>
            <div>
              <label className="lbl">{t("อีเมล (จากบัญชี Google)")}</label>
              <input className="field" value={email} readOnly tabIndex={-1} />
            </div>
            <div>
              <label className="lbl">{t("ชื่อ-นามสกุล *")}</label>
              <input className="field" style={bad(d.name.trim().length < 2)} value={d.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" />
            </div>
            <div>
              <label className="lbl">{t("เบอร์โทรศัพท์ *")}</label>
              <input className="field" style={bad(!phoneOk(d.phone))} value={d.phone} onChange={(e) => set("phone", e.target.value)} inputMode="tel" autoComplete="tel" placeholder="08x-xxx-xxxx" />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div>
              <label className="lbl">{t("จังหวัดของโรงเรียน *")}</label>
              <ProvinceAutocomplete provinces={provinces} value={d.province} invalid={tried && !d.province} onChange={(v) => { set("province", v); set("school", ""); }} />
            </div>
            <SchoolAutocomplete key={d.province} name="school" province={d.province} initial={d.school} onChange={(v) => set("school", v)} />
            <div>
              <label className="lbl">{t("ระดับชั้น *")}</label>
              <select className="field" style={bad(!d.level)} value={d.level} onChange={(e) => { set("level", e.target.value); set("grade", ""); }}>
                <option value="" disabled>{t("เลือกระดับชั้น")}</option>
                {Object.keys(GradeS).map((l) => <option key={l} value={l}>{t(l)}</option>)}
              </select>
            </div>
            {grades.length > 0 && (
              <div>
                <label className="lbl">{t("ชั้น / ปี *")}</label>
                <select className="field" style={bad(!d.grade)} value={d.grade} onChange={(e) => set("grade", e.target.value)}>
                  <option value="" disabled>{t("เลือกชั้น/ปี")}</option>
                  {grades.map((g) => <option key={g} value={g}>{t(g)}</option>)}
                </select>
              </div>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <label className="lbl">{t("สาขาที่สนใจ")} <span className="font-normal text-muted">{t("(ไม่บังคับ เลือกได้หลายสาขา)")}</span></label>
              <div className="space-y-2">
                {BRANCHES.map((b) => {
                  const on = d.interests.includes(b.id);
                  return (
                    <button key={b.id} type="button" aria-pressed={on}
                      onClick={() => set("interests", on ? d.interests.filter((x) => x !== b.id) : [...d.interests, b.id])}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left"
                      style={{ border: `2px solid ${on ? b.color : "#e9e4ef"}`, background: on ? b.soft : "#fff" }}>
                      <span className="w-14 text-center text-[1.0625rem] font-extrabold" style={{ color: b.ink }}>{b.id}</span>
                      <span className="min-w-0 flex-1 text-[0.8125rem] leading-snug text-body">{b.name}</span>
                      <span className="grid h-6 w-6 flex-none place-items-center rounded-full text-[0.8125rem] font-bold" style={{ background: on ? b.color : "#f1edf5", color: on ? "#fff" : "#9b89ac" }}>{on ? "✓" : "+"}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="lbl">{t("รอบเวลาเยี่ยมชม *")}</label>
              <div className="space-y-2">
                {SLOT_OPTIONS.map((o) => (
                  <button key={o} type="button" aria-pressed={d.slot === o} onClick={() => set("slot", o)}
                    className={`flex w-full items-center gap-3 rounded-xl border-2 px-3 py-3 text-left text-[0.9375rem] font-bold ${d.slot === o ? "border-brand bg-orange-50 text-brand" : "border-line bg-surface text-body"}`}>
                    <span className={`grid h-5 w-5 flex-none place-items-center rounded-full border-2 ${d.slot === o ? "border-brand" : "border-slate-300"}`}>{d.slot === o && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}</span>
                    {slotDisplay(o, null, lang)}
                  </button>
                ))}
              </div>
              {tried && !d.slot && <p className="mt-1 text-[0.8125rem] text-red-600">{t("กรุณาเลือกรอบเวลาเยี่ยมชม")}</p>}
            </div>
            <input value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            <label className="flex items-start gap-3 text-[0.8125rem] leading-relaxed text-body">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 accent-[#ff7a00]" />
              {t("ยินยอมให้เก็บและใช้ข้อมูลส่วนบุคคลเพื่อการลงทะเบียนและเช็คอินเข้าร่วมงานนี้เท่านั้น")}
            </label>
          </>
        )}

        {err && <p className="text-[0.8125rem] font-semibold text-red-600">{err}</p>}

        <div className="flex gap-3">
          {step > 0 && <button type="button" className="btn btn-ghost !w-28 shrink-0" disabled={busy} onClick={() => { setStep(step - 1); setErr(""); setTried(false); }}>← {t("กลับ")}</button>}
          {step < 2
            ? <button type="button" className="btn flex-1" onClick={next}>{t("ถัดไป")} →</button>
            : <button type="button" className="btn flex-1" disabled={busy} onClick={submit}>{busy ? t("กำลังบันทึก...") : t("ลงทะเบียนและรับ QR")}</button>}
        </div>
      </div>
    </div>
  );
}
