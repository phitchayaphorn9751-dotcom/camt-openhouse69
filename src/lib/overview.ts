import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { listGroups } from "@/lib/groups";

import { OVERVIEW_DAYS, SEGMENTS, type OvCell, type Overview, type SegKey } from "@/lib/overview-types";

const bkk = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date(iso));

/**
 * ตารางภาพรวมรายวัน (ตามรายงานสรุป): กลุ่ม × [ลงทะเบียน เช็คอิน ปรึกษาพอร์ต ทำแบบประเมิน รับรางวัล]
 * ลงทะเบียน = regDayOf จาก groupDays · เช็คอิน = วันที่สแกนเข้างาน · ปรึกษาพอร์ต = บัตรคิววันนั้น · แบบประเมิน/รางวัล = วันที่ทำรายการ
 * สำนักพัฒและ Roblox ซ้อนกับผู้ลงทะเบียนล่วงหน้า/Walk-in จึงรวมแถวไม่ได้
 */
export async function getOverview(regDayOf: Record<string, string | null>): Promise<Overview> {
  const sb = db();
  const labels = await listGroups();
  const gid = (re: RegExp) => labels.find((g) => re.test(g.label))?.id;
  const devId = gid(/สำนักพัฒ/), rbxId = gid(/roblox/i);
  const [ps, ck, pg, tk, gck] = await Promise.all([
    fetchAll(() => sb.from("participants").select("id, source, extra").order("id")),
    fetchAll(() => sb.from("checkins").select("participant_id, checked_in_at").order("checked_in_at", { ascending: true }).order("id")),
    fetchAll(() => sb.from("participant_groups").select("participant_id, group_id").order("participant_id").order("group_id")),
    fetchAll(() => sb.from("queue_tickets").select("participant_id, event_date, status").order("event_date").order("participant_id")),
    rbxId ? fetchAll(() => sb.from("group_checkins").select("participant_id, checked_in_at").eq("group_id", rbxId).order("checked_in_at", { ascending: true }).order("id")) : Promise.resolve({ data: [] as { participant_id: string; checked_in_at: string }[] }),
  ]);
  const ov = {} as Overview;
  for (const s of SEGMENTS) { ov[s.key] = { sum: { reg: 0, in: 0, clinic: 0, clinicIssued: 0, survey: 0, reward: 0 } }; for (const d of OVERVIEW_DAYS) ov[s.key][d] = { reg: 0, in: 0, clinic: 0, clinicIssued: 0, survey: 0, reward: 0 }; }

  const segsOf = new Map<string, SegKey[]>();
  const inGroup = new Map<string, Set<string>>();
  for (const r of (pg.data ?? []) as { participant_id: string; group_id: string }[]) (inGroup.get(r.participant_id) ?? inGroup.set(r.participant_id, new Set()).get(r.participant_id)!).add(r.group_id);
  type Extra = { survey?: { at?: string }; reward?: { at?: string } } | null;
  for (const p of (ps.data ?? []) as { id: string; source: string | null; extra: Extra }[]) {
    // สมัครล่วงหน้า / สมัครหน้างาน / สมัครจากสำนักพัฒ แยกกันไม่ซ้ำ (ใครอยู่กลุ่มสำนักพัฒนับเป็นสำนักพัฒ) รวมกัน = ทั้งหมด · Roblox เป็นอีกงาน นับซ้อนได้
    // Roblox เป็นอีกงาน: เด็กคนเดียวเข้าได้ทั้งสองงาน จึงนับซ้อนได้ (อยู่ทั้งแถว Roblox และกลุ่มงานหลักของตัวเอง)
    const g = inGroup.get(p.id);
    const isDev = !!(devId && g?.has(devId));
    const isRbx = !!(rbxId && g?.has(rbxId));
    const segs: SegKey[] = ["all", isDev ? "dev" : p.source === "walkin" ? "walkin" : "adv"];
    if (isRbx) segs.push("rbx");
    segsOf.set(p.id, segs);
  }
  const bump = (id: string, day: string | null | undefined, k: keyof OvCell, only?: SegKey) => {
    if (!day || !(OVERVIEW_DAYS as readonly string[]).includes(day)) return;
    for (const s of only ? [only] : (segsOf.get(id) ?? []).filter((x) => x !== "rbx" || k === "reg")) { ov[s][day][k]++; ov[s].sum[k]++; }
  };
  for (const [id, d] of Object.entries(regDayOf)) bump(id, d, "reg");
  for (const r of (gck.data ?? []) as { participant_id: string; checked_in_at: string }[]) bump(r.participant_id, bkk(r.checked_in_at), "in", "rbx"); // Roblox เข้าร่วม = เช็คอินงาน Roblox
  const seen = new Set<string>();
  for (const r of (ck.data ?? []) as { participant_id: string; checked_in_at: string }[]) if (!seen.has(r.participant_id)) { seen.add(r.participant_id); bump(r.participant_id, bkk(r.checked_in_at), "in"); }
  for (const p of (ps.data ?? []) as { id: string; extra: Extra }[]) {
    if (p.extra?.survey?.at) bump(p.id, bkk(p.extra.survey.at), "survey");
    if (p.extra?.reward?.at) bump(p.id, bkk(p.extra.reward.at), "reward");
  }
  for (const t of (tk.data ?? []) as { participant_id: string; event_date: string; status: string }[]) {
    bump(t.participant_id, t.event_date, "clinicIssued");
    if (t.status === "done") bump(t.participant_id, t.event_date, "clinic");
  }
  return ov;
}
