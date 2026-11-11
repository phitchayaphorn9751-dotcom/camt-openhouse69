"use client";
import { useCallback, useEffect, useState } from "react";
import { confirmDialog, notify } from "@/lib/toast";
import CampaignPanel from "./CampaignPanel";
import MailPanel from "./MailPanel";

type Group = { id: string; label: string; color: string };
type Tpl = { id: string; name: string; subject: string; hasLink: boolean };
/** รหัสเทมเพลตที่เลือก: ticket:none = ตั๋วเข้างาน (ผู้เข้าร่วม) · ticket:<groupId> = ตั๋วเข้างาน (กลุ่ม) · ann:<id> = ประกาศ */
type Sel = string;

/**
 * ส่งอีเมลแจ้งผู้สมัคร: เลือก "เทมเพลต" แล้วส่งตามขั้นตอนเดียวกัน
 * - ตั๋วเข้างาน (ผู้เข้าร่วม / แต่ละกลุ่ม): เทมเพลตเดิมที่ใช้ส่งไปแล้ว (แบบคนเดียว + แบบหลาย QR) ผูกกับกลุ่มผู้รับของมัน
 * - ประกาศ: เทมเพลตที่เพิ่ม/ทำสำเนา/ลบได้ ส่งให้กลุ่มไหนก็ได้ตอนกดส่ง · จำสถานะการส่งแยกต่อเทมเพลต
 */
export default function EmailCenter({ groups }: { groups: Group[] }) {
  const [tpls, setTpls] = useState<Tpl[] | null>(null);
  const [sel, setSel] = useState<Sel>("ticket:none");
  const [manage, setManage] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/admin/mail/campaign?templates=1", { cache: "no-store" });
    if (r.ok) setTpls((await r.json()).templates);
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const ticketTpls = [{ key: "ticket:none", name: "ตั๋วเข้างาน — ผู้เข้าร่วม", note: "คนเดียว + หลาย QR" }, ...groups.map((g) => ({ key: `ticket:${g.id}`, name: `ตั๋วเข้างาน — กลุ่ม ${g.label}`, note: "คนเดียว + หลาย QR" }))];
  const options = [...ticketTpls.map((t) => [t.key, t.name] as const), ...(tpls ?? []).map((t) => [`ann:${t.id}`, `ประกาศ — ${t.name}`] as const)];

  async function act(body: object, ok: string) {
    setBusy(true);
    const r = await fetch("/api/admin/mail/campaign", { method: "POST", body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { notify("error", "ทำรายการไม่สำเร็จ", j.error); return; }
    notify("success", ok); await load();
    if (j.config?.id) { setSel(`ann:${j.config.id}`); setManage(false); }
  }
  async function remove(t: Tpl) {
    if (!(await confirmDialog("ลบเทมเพลตนี้?", "ลบเฉพาะเทมเพลต ประวัติว่าใครได้รับอีเมลนี้ไปแล้วยังเก็บอยู่ในข้อมูลผู้สมัคร", { highlight: t.name, okLabel: "ลบ", danger: true }))) return;
    const r = await fetch(`/api/admin/mail/campaign?id=${t.id}`, { method: "DELETE" });
    if (r.ok) { notify("success", "ลบแล้ว"); if (sel === `ann:${t.id}`) setSel("ticket:none"); await load(); } else notify("error", "ลบไม่สำเร็จ");
  }

  const [kind, id] = [sel.split(":")[0], sel.slice(sel.indexOf(":") + 1)];
  return (
    <div className="space-y-3">
      <div className="card p-3 md:p-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block min-w-0 flex-1 text-[0.875rem] font-bold">เลือกเทมเพลตที่จะส่ง
            <select value={sel} onChange={(e) => setSel(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-[0.9375rem] font-normal">
              {options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
          <button onClick={() => setManage((v) => !v)} className="btn btn-ghost !min-h-11 !px-4 !text-[0.875rem]">{manage ? "ปิดการจัดการ" : "จัดการเทมเพลต"}</button>
        </div>
        {manage && (
          <div className="mt-3 space-y-3 border-t border-line pt-3">
            <div>
              <p className="mb-1.5 text-[0.8125rem] font-bold text-muted">ตั๋วเข้างาน (เทมเพลตที่ใช้ส่งไปแล้ว ไม่เปลี่ยน)</p>
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                {ticketTpls.map((t) => (
                  <li key={t.key} className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                    <div className="min-w-0"><p className="truncate text-[0.9375rem] font-bold">{t.name}</p><p className="text-[0.8125rem] text-muted">{t.note} · แก้ข้อความได้ในหน้าส่ง</p></div>
                    <button onClick={() => { setSel(t.key); setManage(false); }} className="shrink-0 rounded-lg border border-line px-3 py-1.5 text-[0.8125rem] font-semibold hover:bg-page">เปิด</button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2"><p className="text-[0.8125rem] font-bold text-muted">ประกาศ (เพิ่มเทมเพลตได้)</p>
                <button disabled={busy} onClick={() => void act({ action: "create" }, "เพิ่มเทมเพลตแล้ว")} className="rounded-lg bg-brand px-3 py-1.5 text-[0.8125rem] font-bold text-white">+ เพิ่มเทมเพลต</button></div>
              {tpls && tpls.length ? (
                <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                  {tpls.map((t) => (
                    <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                      <div className="min-w-0"><p className="truncate text-[0.9375rem] font-bold">{t.name}</p><p className="truncate text-[0.8125rem] text-muted">{t.subject}{t.hasLink ? " · มีลิงก์" : ""}</p></div>
                      <div className="flex shrink-0 gap-2">
                        <button onClick={() => { setSel(`ann:${t.id}`); setManage(false); }} className="rounded-lg border border-line px-3 py-1.5 text-[0.8125rem] font-semibold hover:bg-page">เปิด/แก้ไข</button>
                        <button disabled={busy} onClick={() => void act({ action: "duplicate", id: t.id }, "ทำสำเนาแล้ว")} className="rounded-lg border border-line px-3 py-1.5 text-[0.8125rem] font-semibold hover:bg-page">ทำสำเนา</button>
                        <button onClick={() => void remove(t)} className="rounded-lg border border-line px-3 py-1.5 text-[0.8125rem] font-semibold text-red-600 hover:bg-page">ลบ</button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="rounded-xl border border-dashed border-line px-3 py-5 text-center text-[0.875rem] text-muted">ยังไม่มีเทมเพลตประกาศ กด “+ เพิ่มเทมเพลต” เพื่อสร้าง</p>}
            </div>
          </div>
        )}
      </div>

      {kind === "ticket" ? (
        <MailPanel key={sel} groups={groups} lockGroup={id === "none" ? "none" : id} />
      ) : tpls && !tpls.some((t) => t.id === id) ? (
        <div className="card p-6 text-center text-[0.875rem] text-muted">ไม่พบเทมเพลตนี้</div>
      ) : (
        <CampaignPanel key={sel} groups={groups} tid={id} onChanged={() => void load()} />
      )}
    </div>
  );
}
