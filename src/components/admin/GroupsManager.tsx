"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { GROUP_COLORS, type GroupStat } from "@/lib/groups";
import { confirmDialog, notify } from "@/lib/toast";

/** หน้าจัดการกลุ่มผู้ใช้: เพิ่ม / แก้ชื่อ-สี / ลบ (เฉพาะกลุ่มที่ไม่มีสมาชิก) พร้อมจำนวนคนและที่เช็คอินแล้ว */
export default function GroupsManager() {
  const [groups, setGroups] = useState<GroupStat[] | null>(null);
  const [error, setError] = useState("");
  const [label, setLabel] = useState("");
  const [color, setColor] = useState(GROUP_COLORS[0]);
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<{ id: string; label: string; color: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/groups", { cache: "no-store" });
      if (!r.ok) throw new Error();
      setGroups((await r.json()).groups);
      setError("");
    } catch { setError("โหลดไม่สำเร็จ (ถ้ายังไม่ได้รันไฟล์ SQL 0005_groups.sql ใน Supabase ให้รันก่อน)"); setGroups([]); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function call(method: "POST" | "PATCH", body: object, okText: string) {
    setBusy(true);
    const r = await fetch("/api/admin/groups", { method, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { notify("success", okText); await load(); } else notify("error", "ทำรายการไม่สำเร็จ", j.error);
    setBusy(false);
    return r.ok;
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (await call("POST", { label, color }, "เพิ่มกลุ่มแล้ว")) {
      setLabel(""); setColor(GROUP_COLORS[((groups?.length ?? 0) + 1) % GROUP_COLORS.length]);
    }
  }
  async function saveEdit() {
    if (edit && (await call("PATCH", edit, "บันทึกแล้ว"))) setEdit(null);
  }
  async function remove(g: GroupStat) {
    if (!(await confirmDialog("ลบกลุ่มนี้?", g.members ? `กลุ่มนี้ยังมีสมาชิก ${g.members} คน ลบไม่ได้ กรุณานำสมาชิกออกก่อน` : "ลบกลุ่มนี้ออกจากระบบ", { okLabel: "ลบกลุ่ม", danger: true, highlight: g.label }))) return;
    const r = await fetch(`/api/admin/groups?id=${g.id}`, { method: "DELETE" });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { notify("success", "ลบกลุ่มแล้ว", g.label); await load(); } else notify("error", "ลบไม่ได้", j.error);
  }

  const swatches = (v: string, on: (c: string) => void) => (
    <div className="flex flex-wrap gap-2">
      {GROUP_COLORS.map((c) => (
        <button key={c} type="button" onClick={() => on(c)} aria-label={`สี ${c}`} aria-pressed={v === c}
          className="h-8 w-8 rounded-full border-2" style={{ background: c, borderColor: v === c ? "var(--ink)" : "transparent" }} />
      ))}
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <form onSubmit={add} className="card space-y-3 p-4 md:p-5">
        <h2 className="text-[1.0625rem] font-extrabold">เพิ่มกลุ่มใหม่</h2>
        <div className="flex flex-wrap items-center gap-3">
          <input className="field min-w-0 flex-1 md:max-w-sm" placeholder="ชื่อกลุ่ม เช่น นักเรียน / ผู้ปกครอง" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} />
          {swatches(color, setColor)}
          <button className="btn !min-h-12 !px-5" disabled={busy || !label.trim()}>+ เพิ่มกลุ่ม</button>
        </div>
      </form>

      {error && <p className="card p-4 text-[0.875rem] font-semibold text-red-600">{error}</p>}
      {groups === null && <div className="card p-6 text-center text-muted">กำลังโหลด...</div>}
      {groups && groups.length === 0 && !error && <div className="card p-6 text-center text-muted">ยังไม่มีกลุ่ม เพิ่มกลุ่มแรกด้านบน หรือพิมพ์ชื่อกลุ่มใหม่ตอนนำเข้าไฟล์ก็ได้</div>}

      <div className="grid gap-3 md:grid-cols-2">
        {groups?.map((g) => {
          const editing = edit?.id === g.id;
          return (
            <section key={g.id} className="card overflow-hidden">
              <div className="h-1.5" style={{ background: g.color }} />
              <div className="space-y-3 p-4">
                {editing ? (
                  <div className="space-y-2">
                    <input className="field" value={edit.label} onChange={(e) => setEdit({ ...edit, label: e.target.value })} maxLength={60} />
                    {swatches(edit.color, (c) => setEdit({ ...edit, color: c }))}
                    <div className="flex gap-2">
                      <button className="btn !min-h-10 !px-4 !text-[0.875rem]" disabled={busy || !edit.label.trim()} onClick={saveEdit}>บันทึก</button>
                      <button className="btn btn-ghost !min-h-10 !px-4 !text-[0.875rem]" onClick={() => setEdit(null)}>ยกเลิก</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-[1.125rem] font-extrabold"><span className="inline-block h-3.5 w-3.5 rounded-full" style={{ background: g.color }} />{g.label}</h3>
                    <div className="flex gap-1 text-[0.8125rem] font-semibold">
                      <button className="rounded-lg px-2.5 py-1 text-muted hover:bg-surface-2" onClick={() => setEdit({ id: g.id, label: g.label, color: g.color })}>แก้ไข</button>
                      <button className="rounded-lg px-2.5 py-1 text-red-600 hover:bg-red-50" onClick={() => remove(g)}>ลบ</button>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-surface-2 py-2"><div className="text-[1.5rem] font-extrabold leading-none">{g.members}</div><div className="mt-1 text-[0.75rem] text-muted">สมาชิก</div></div>
                  <div className="rounded-xl bg-surface-2 py-2"><div className="text-[1.5rem] font-extrabold leading-none">{g.checkedIn}</div><div className="mt-1 text-[0.75rem] text-muted">เช็คอินแล้ว</div></div>
                  <div className="rounded-xl bg-surface-2 py-2"><div className="text-[1.5rem] font-extrabold leading-none">{Math.max(0, g.members - g.checkedIn)}</div><div className="mt-1 text-[0.75rem] text-muted">ขาด</div></div>
                </div>
                <Link href={`/participants?group=${g.id}`} className="block rounded-xl border border-line py-2 text-center text-[0.875rem] font-bold text-brand hover:bg-surface-2">ดูรายชื่อในกลุ่มนี้ →</Link>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
