import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { requireRole } from "@/lib/auth";
import { groupsByParticipant, listGroups } from "@/lib/groups";

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** ส่งออกรายชื่อผู้ลงทะเบียนเป็น CSV (เปิดใน Excel ได้ ภาษาไทยไม่เพี้ยน) — เฉพาะแอดมิน · ?group=<id> เฉพาะสมาชิกกลุ่มนั้น */
export async function GET(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = db();

  // ?group=<id> เฉพาะสมาชิกกลุ่มนั้น · ?group=none เฉพาะผู้เข้าร่วมทั่วไป (ไม่มีกลุ่ม) · ไม่ระบุ = ทุกคน (มีคอลัมน์กลุ่ม)
  const gParam = new URL(req.url).searchParams.get("group") ?? "";
  const gSel = gParam && gParam !== "none" ? (await listGroups()).find((g) => g.id === gParam) : undefined;
  const onlyNone = gParam === "none";

  const build = () => {
    let q = sb.from("participants")
      .select(`id, code, name, email, phone, school, source, extra, created_at, checkins(checked_in_at, method, station)${gSel ? ", pgf:participant_groups!inner(group_id)" : ""}` as "*")
      .order("created_at", { ascending: true }).order("id");
    if (gSel) q = q.eq("pgf.group_id", gSel.id);
    return q;
  };
  const { data: all, error } = await fetchAll(build);
  if (error) return NextResponse.json({ error: "query failed" }, { status: 500 });

  // กลุ่มของแต่ละคน (ดึงเป็นชุด ชุดละ 500 คน)
  const gmap = new Map<string, string>();
  const ids = (all ?? []).map((p) => p.id as string);
  for (let i = 0; i < ids.length; i += 500) {
    const part = await groupsByParticipant(ids.slice(i, i + 500));
    for (const [pid, gs] of part) gmap.set(pid, gs.map((g) => g.label).join(" / "));
  }

  const data = onlyNone ? (all ?? []).filter((p) => !gmap.has(p.id as string)) : (all ?? []);

  const head = ["รหัส", "ชื่อ-นามสกุล", "กลุ่ม", "อีเมล", "เบอร์โทร", "จังหวัด", "โรงเรียน", "ระดับชั้น", "ชั้น/ปี", "รอบเวลาเยี่ยมชม", "ที่มา", "ลงทะเบียนเมื่อ", "เช็คอินเมื่อ", "วิธีเช็คอิน", "จุดเช็คอิน", "ทำแบบประเมินแล้ว", "รับของที่ระลึกเมื่อ"];
  const lines = [head.join(",")];
  for (const p of data ?? []) {
    const c = Array.isArray(p.checkins) ? p.checkins[0] : p.checkins;
    const x = (p.extra ?? {}) as { level?: string; grade?: string; province?: string; slot?: string; survey?: unknown; reward?: { at?: string } };
    lines.push([
      p.code, p.name, gmap.get(p.id as string) ?? "", p.email, p.phone, x.province, p.school, x.level, x.grade, x.slot,
      p.source === "walkin" ? "Walk-in" : "สมัครล่วงหน้า", p.created_at, c?.checked_in_at, c?.method, c?.station,
      x.survey ? "ใช่" : "", x.reward?.at ?? "",
    ].map(esc).join(","));
  }
  const fname = gSel ? `nextopia-${gSel.label.replace(/[^\p{L}\p{N}_-]+/gu, "_")}.csv` : onlyNone ? "nextopia-general.csv" : "nextopia-participants.csv";
  return new Response("\ufeff" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="nextopia.csv"; filename*=UTF-8''${encodeURIComponent(fname)}`,
    },
  });
}
