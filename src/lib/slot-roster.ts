import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { tableMissing } from "@/lib/group-checkin";
import { dayPeriod } from "@/lib/slot";

type Row = { checked_in_at: string; participants: { code: string; name: string; school: string | null; source: string } | { code: string; name: string; school: string | null; source: string }[] | null };

const dateBkk = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date(iso));
const ABBR = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
export const dayText = (d: string) => { const [, m, da] = d.split("-").map(Number); return `${da} ${ABBR[m - 1]}`; };
const EVENT_DAYS = ["2026-11-12", "2026-11-13"];

export type RosterSlot = { key: string; label: string; count: number; level: "all" | "day" | "period" };

/**
 * นับคนเช็คอินต่อวันต่อช่วง (เช้า = ก่อน 12:00 · บ่าย = 12:00 เป็นต้นไป เวลาไทย) จากเวลาเช็คอินจริง
 * want: "" = ทั้งหมด · "day:YYYY-MM-DD" = ทั้งวัน · "YYYY-MM-DD|เช้า" / "YYYY-MM-DD|บ่าย" = ช่วงนั้น
 */
export async function checkinRoster(want: string, scope = "") {
  const { data, error } = await fetchAll(() => {
    const q = db().from(scope ? "group_checkins" : "checkins").select("checked_in_at, participants(code, name, school, source)");
    return (scope ? q.eq("group_id", scope) : q).order("checked_in_at", { ascending: false }).order("id");
  });
  if (error && !(scope && tableMissing(error))) throw new Error("query failed");
  const rows = ((data ?? []) as unknown as Row[]).map((r) => {
    const p = Array.isArray(r.participants) ? r.participants[0] : r.participants;
    return { at: r.checked_in_at, date: dateBkk(r.checked_in_at), period: dayPeriod(r.checked_in_at), p };
  });
  const days = [...new Set([...EVENT_DAYS, ...rows.map((r) => r.date)])].sort();
  const n = (f: (r: (typeof rows)[number]) => boolean) => rows.filter(f).length;

  const slots: RosterSlot[] = [{ key: "", label: "ทุกวัน", count: rows.length, level: "all" }];
  for (const d of days) {
    slots.push({ key: `day:${d}`, label: `${dayText(d)} · ทั้งวัน`, count: n((r) => r.date === d), level: "day" });
    for (const per of ["เช้า", "บ่าย"] as const) slots.push({ key: `${d}|${per}`, label: `${per === "เช้า" ? "เช้า (ก่อน 12:00 น.)" : "บ่าย (12:00 น. เป็นต้นไป)"}`, count: n((r) => r.date === d && r.period === per), level: "period" });
  }

  const [scopeDay] = want.startsWith("day:") ? [want.slice(4)] : want.includes("|") ? [want.split("|")[0]] : [""];
  const inScope = rows.filter((r) => !scopeDay || r.date === scopeDay);
  const summary = { total: inScope.length, morning: inScope.filter((r) => r.period === "เช้า").length, afternoon: inScope.filter((r) => r.period === "บ่าย").length, day: scopeDay ? dayText(scopeDay) : "ทุกวัน" };

  const pick = rows.filter((r) => (want === "" ? true : want.startsWith("day:") ? r.date === want.slice(4) : `${r.date}|${r.period}` === want));
  const people = pick.slice(0, 2000).map((r) => ({ key: `${r.at}-${r.p?.code}`, code: r.p?.code ?? "", name: r.p?.name ?? "—", school: r.p?.school ?? null, source: r.p?.source ?? "", at: r.at, date: dayText(r.date), period: r.period }));
  return { slots, summary, people, shown: pick.length };
}
