import { db } from "@/lib/db";
import { fetchAll } from "@/lib/fetch-all";
import { bust, cached } from "@/lib/memo";

/** สาขาทั้ง 5 และสีประจำสาขา (ใช้ทั้งฝั่งน้องและเจ้าหน้าที่) */
export const BRANCHES = [
  { id: "SE", name: "Software Engineering", color: "#7744b4", soft: "#f4eafd", ink: "#653393" },
  { id: "ANI", name: "Animation and Visual Effects", color: "#e6b221", soft: "#fff9df", ink: "#835e09" },
  { id: "MMIT", name: "Modern Management and Information Technology", color: "#2f9bd5", soft: "#e9f7ff", ink: "#146b9b" },
  { id: "DG", name: "Digital Game", color: "#2aa66c", soft: "#eaf9ef", ink: "#13784d" },
  { id: "DII", name: "Digital Industry Integration", color: "#f47a27", soft: "#fff1e5", ink: "#bb5912" },
] as const;
export type BranchId = (typeof BRANCHES)[number]["id"];
export const BRANCH_IDS: string[] = BRANCHES.map((b) => b.id);
export const branchOf = (id: string) => BRANCHES.find((b) => b.id === id);

export type QStatus = "waiting" | "requested" | "called" | "serving" | "done" | "skipped" | "cancelled";
export const ACTIVE: QStatus[] = ["waiting", "requested", "called", "serving"];
export const STATUS_TEXT: Record<QStatus, string> = {
  waiting: "รอเรียก", requested: "กำลังเรียกคิว", called: "เรียกแล้ว", serving: "กำลังปรึกษา",
  done: "เสร็จสิ้น", skipped: "ข้ามคิว", cancelled: "ยกเลิก",
};

export const ticketCode = (branch: string, num: number) => `${branch}-${String(num).padStart(3, "0")}`;

/** วันงานตามเวลาไทย (YYYY-MM-DD): เลขคิวเริ่มใหม่ทุกวัน */
export const eventDate = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());

export type TicketRow = {
  id: string; participant_id: string; event_date: string; branch: string; num: number; status: QStatus;
  desk_key: string | null; point: string | null; queued_at: string; created_at: string;
  requested_at: string | null; called_at: string | null; started_at: string | null; finished_at: string | null; repeat_count: number;
};
const COLS = "id, participant_id, event_date, branch, num, status, desk_key, point, queued_at, created_at, requested_at, called_at, started_at, finished_at, repeat_count";

export type Result<T = unknown> = { ok: true; data: T } | { ok: false; status: number; error: string };
const fail = (status: number, error: string): Result<never> => ({ ok: false, status, error });

export function queueOpen(): Promise<boolean> {
  return cached("settings:queue_open", 10_000, async () => {
    const { data } = await db().from("settings").select("value").eq("key", "queue_open").maybeSingle();
    return data?.value !== false;
  });
}
export const bustQueueOpen = () => bust("settings:queue_open");

/** สาขาที่ปิดรับปรึกษา (ไม่ขึ้นให้น้องเลือกรับคิว · คิวที่รออยู่แล้วยังให้บริการต่อ) */
export function getClosedBranches(): Promise<string[]> {
  return cached("settings:queue_closed", 5_000, async () => {
    const { data } = await db().from("settings").select("value").eq("key", "queue_closed_branches").maybeSingle();
    return Array.isArray(data?.value) ? (data!.value as unknown[]).filter((b): b is string => typeof b === "string" && BRANCH_IDS.includes(b)) : [];
  });
}
export async function setBranchOpen(branch: string, open: boolean): Promise<boolean> {
  const cur = new Set(await getClosedBranches());
  if (open) cur.delete(branch); else cur.add(branch);
  const { error } = await db().from("settings").upsert({ key: "queue_closed_branches", value: [...cur] });
  bust("settings:queue_closed");
  return !error;
}

/** คิวที่รออยู่ของวันนี้ (แคช 3 วินาที ใช้ร่วมกันทุกคนที่เปิดหน้า /my) */
const waitingRows = () => cached(`queue:waiting:${eventDate()}`, 3_000, async () => {
  const { data } = await fetchAll(() => db().from("queue_tickets").select("branch, queued_at").eq("event_date", eventDate()).eq("status", "waiting").order("queued_at").order("id"));
  return (data ?? []) as { branch: string; queued_at: string }[];
});

const uniqueName = (e: { code?: string; message?: string } | null, name: string) => e?.code === "23505" && (e.message ?? "").includes(name);

/** น้องรับคิว: ต้องเช็คอินแล้ว เปิดระบบคิวอยู่ และไม่มีคิวที่ยังใช้งานอยู่ */
export async function issueTicket(participantId: string, branch: string): Promise<Result<TicketRow>> {
  if (!BRANCH_IDS.includes(branch)) return fail(400, "สาขาไม่ถูกต้อง");
  if (!(await queueOpen())) return fail(403, "ขณะนี้ปิดรับคิว");
  if ((await getClosedBranches()).includes(branch)) return fail(403, "สาขานี้ปิดรับปรึกษาแล้ว");
  const sb = db();
  const { data: ci } = await sb.from("checkins").select("id").eq("participant_id", participantId).maybeSingle();
  if (!ci) return fail(403, "ต้องเช็คอินที่งานก่อนจึงจะรับคิวได้");
  const day = eventDate();

  for (let i = 0; i < 6; i++) {
    const { data: last } = await sb.from("queue_tickets").select("num").eq("event_date", day).eq("branch", branch).order("num", { ascending: false }).limit(1).maybeSingle();
    const { data, error } = await sb.from("queue_tickets")
      .insert({ participant_id: participantId, event_date: day, branch, num: (last?.num ?? 0) + 1 })
      .select(COLS).single();
    if (!error) return { ok: true, data: data as TicketRow };
    if (uniqueName(error, "queue_one_active_per_person")) return fail(409, "คุณมีคิวที่ยังใช้งานอยู่แล้ว กรุณาใช้คิวเดิมให้เสร็จก่อน");
    if (!uniqueName(error, "queue_tickets_number_key")) return fail(500, "รับคิวไม่สำเร็จ กรุณาลองใหม่");
    // เลขชนกับคนอื่นที่รับพร้อมกัน → ลองใหม่
  }
  return fail(503, "ระบบคิวกำลังหนาแน่น กรุณาลองใหม่อีกครั้ง");
}

/** จุดเรียกคิว: แอดมินเพิ่ม/ลดได้ และกำหนดว่าจุดหนึ่งดูแลคำขอจากสาขาไหนบ้าง (สาขาหนึ่งอยู่ได้จุดเดียว) */
export type CallPoint = { id: string; name: string; branches: string[] };
const POINTS_KEY = "queue_points";

export function getPoints(): Promise<CallPoint[]> {
  return cached(`settings:${POINTS_KEY}`, 5_000, async () => {
    const sb = db();
    const { data } = await sb.from("settings").select("value").eq("key", POINTS_KEY).maybeSingle();
    const v = data?.value;
    if (Array.isArray(v) && v.length) {
      const pts = v.filter((x): x is CallPoint => !!x && typeof x.id === "string" && typeof x.name === "string" && Array.isArray(x.branches));
      if (pts.length) return pts.map((x) => ({ id: x.id, name: x.name, branches: x.branches.filter((b) => BRANCH_IDS.includes(b)) }));
    }
    // ยังไม่เคยตั้งค่า: สร้างจากจุดเดิมของโต๊ะ (A/B) หรือ 1 จุดรวมทุกสาขา
    const { data: desks } = await sb.from("queue_desks").select("branch, point");
    const by = new Map<string, Set<string>>();
    for (const d of desks ?? []) { const k = String(d.point || "A"); if (!by.has(k)) by.set(k, new Set()); by.get(k)!.add(d.branch as string); }
    const out: CallPoint[] = [...by.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([id, set]) => ({ id, name: `จุด ${id}`, branches: BRANCH_IDS.filter((b) => set.has(b)) }));
    const taken = new Set(out.flatMap((x) => x.branches));
    const rest = BRANCH_IDS.filter((b) => !taken.has(b));
    if (!out.length) return [{ id: "A", name: "จุด A", branches: BRANCH_IDS }];
    if (rest.length) out[0].branches.push(...rest);
    return out;
  });
}
export const bustPoints = () => bust(`settings:${POINTS_KEY}`);
export const pointOfBranch = (points: CallPoint[], branch: string) => points.find((p) => p.branches.includes(branch));

export type Action = "next" | "announce" | "repeat" | "start" | "finish" | "skip" | "unassign" | "requeue" | "cancel" | "void";

const FROM: Record<Exclude<Action, "next">, QStatus[]> = {
  announce: ["requested"], repeat: ["called"], start: ["called"], finish: ["serving"],
  skip: ["called"], unassign: ["requested"], requeue: ["skipped"], cancel: ["waiting"], void: ["called"],
};
const DONE_TEXT: Record<Exclude<Action, "next">, string> = {
  announce: "ยืนยันการเรียกคิวแล้ว", repeat: "บันทึกการเรียกซ้ำ", start: "เริ่มปรึกษาแล้ว", finish: "จบการปรึกษาแล้ว",
  skip: "ข้ามคิวแล้ว (คืนเข้าคิวได้)", unassign: "คืนคิวเข้ารายการรอแล้ว", requeue: "คืนเข้าคิวแล้ว (ต่อท้ายแถว)", cancel: "ยกเลิกคิวแล้ว", void: "ยกเลิกคิวแล้ว (น้องไม่ไปที่โต๊ะ)",
};

/** เปลี่ยนสถานะคิวแบบมีเงื่อนไข (อัปเดตเฉพาะเมื่อสถานะยังเป็นค่าที่คาดไว้) กันกดซ้ำ/กดพร้อมกัน */
export async function transition(id: string, action: Exclude<Action, "next">, participantId?: string): Promise<Result<{ message: string }>> {
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = {};
  if (action === "announce") Object.assign(patch, { status: "called", called_at: now });
  else if (action === "repeat") Object.assign(patch, { called_at: now });
  else if (action === "start") Object.assign(patch, { status: "serving", started_at: now });
  else if (action === "finish") Object.assign(patch, { status: "done", finished_at: now });
  else if (action === "skip") Object.assign(patch, { status: "skipped", finished_at: now });
  else if (action === "unassign") Object.assign(patch, { status: "waiting", desk_key: null, point: null, requested_at: null });
  else if (action === "requeue") Object.assign(patch, { status: "waiting", desk_key: null, point: null, requested_at: null, called_at: null, finished_at: null, queued_at: now });
  else if (action === "cancel" || action === "void") Object.assign(patch, { status: "cancelled", finished_at: now });

  if (action === "repeat") {
    const { data: cur } = await db().from("queue_tickets").select("repeat_count").eq("id", id).maybeSingle();
    patch.repeat_count = (cur?.repeat_count ?? 0) + 1;
  }
  let q = db().from("queue_tickets").update(patch).eq("id", id).in("status", FROM[action]);
  if (participantId) q = q.eq("participant_id", participantId);
  const { data, error } = await q.select("id");
  if (error) {
    if (uniqueName(error, "queue_one_active_per_person")) return fail(409, "มีคิวอื่นที่ยังใช้งานอยู่ จึงคืนเข้าคิวไม่ได้");
    return fail(500, "ทำรายการไม่สำเร็จ กรุณาลองใหม่");
  }
  if (!data || data.length === 0) return fail(409, "สถานะคิวเปลี่ยนไปแล้ว กรุณารีเฟรช");
  return { ok: true, data: { message: DONE_TEXT[action] } };
}

/** จับจองโต๊ะให้อุปกรณ์นี้ถาวร: ไม่หมดอายุ ปล่อยได้เฉพาะแอดมิน · เครื่องหนึ่งถือได้ 1 โต๊ะ */
export async function claimDesk(key: string, device: string): Promise<Result<null>> {
  const sb = db();
  const { data: d } = await sb.from("queue_desks").select("claimed_by").eq("key", key).maybeSingle();
  if (!d) return fail(404, "ไม่พบโต๊ะนี้");
  if (d.claimed_by === device) return { ok: true, data: null };
  if (d.claimed_by) return fail(409, "โต๊ะนี้มีเครื่องอื่นถืออยู่ ให้แอดมินปล่อยโต๊ะก่อน");
  const { data: other } = await sb.from("queue_desks").select("key").eq("claimed_by", device).neq("key", key).limit(1);
  if (other && other.length) return fail(409, `เครื่องนี้ถือโต๊ะ ${other[0].key} อยู่ หากต้องการเปลี่ยนโต๊ะให้แอดมินปล่อยก่อน`);
  // จองเฉพาะเมื่อโต๊ะยังว่าง กันสองเครื่องจองพร้อมกัน
  const { data: ok } = await sb.from("queue_desks").update({ claimed_by: device, claimed_at: new Date().toISOString() }).eq("key", key).is("claimed_by", null).select("key");
  if (!ok || ok.length === 0) return fail(409, "โต๊ะนี้เพิ่งถูกเครื่องอื่นจองไป");
  return { ok: true, data: null };
}

/** แอดมินปล่อยโต๊ะ */
export async function releaseDesk(key: string): Promise<void> {
  await db().from("queue_desks").update({ claimed_by: null, claimed_at: null }).eq("key", key);
}

/** โต๊ะขอคิวถัดไป: ดึงคิวที่รอนานสุดของสาขานั้นมาผูกกับโต๊ะ */
export async function requestNext(deskKey: string, device?: string): Promise<Result<{ message: string; ticket: TicketRow }>> {
  const sb = db();
  const { data: desk } = await sb.from("queue_desks").select("key, branch, point, enabled").eq("key", deskKey).maybeSingle();
  if (!desk) return fail(404, "ไม่พบโต๊ะนี้");
  if (!desk.enabled) return fail(409, "โต๊ะนี้ปิดให้บริการ");
  if (device) { const c = await claimDesk(deskKey, device); if (!c.ok) return c; }
  const day = eventDate();
  const pt = pointOfBranch(await getPoints(), desk.branch);
  const pointId = pt?.id ?? (desk.point as string);
  const pointName = pt?.name ?? `จุด ${pointId}`;

  for (let i = 0; i < 6; i++) {
    const { data: next } = await sb.from("queue_tickets").select("id")
      .eq("event_date", day).eq("branch", desk.branch).eq("status", "waiting")
      .order("queued_at", { ascending: true }).limit(1).maybeSingle();
    if (!next) return fail(404, "ยังไม่มีนักเรียนรอในสาขานี้");
    const { data, error } = await sb.from("queue_tickets")
      .update({ status: "requested", desk_key: desk.key, point: pointId, requested_at: new Date().toISOString() })
      .eq("id", next.id).eq("status", "waiting").select(COLS);
    if (error) {
      if (uniqueName(error, "queue_one_active_per_desk")) return fail(409, "โต๊ะนี้มีคิวที่ยังไม่จบ กรุณาจบคิวปัจจุบันก่อน");
      return fail(500, "ทำรายการไม่สำเร็จ กรุณาลองใหม่");
    }
    if (data && data.length > 0) {
      const t = data[0] as TicketRow;
      return { ok: true, data: { message: `ส่ง ${ticketCode(t.branch, t.num)} ไปยัง${pointName}แล้ว`, ticket: t } };
    }
    // มีโต๊ะอื่นดึงคิวนี้ไปก่อน → วนหาคิวถัดไป
  }
  return fail(503, "ระบบคิวกำลังหนาแน่น กรุณาลองใหม่");
}

export type BoardTicket = TicketRow & { code: string; name: string; school: string | null; grade: string | null };
export type BoardDesk = { key: string; branch: string; num: number; point: string; enabled: boolean; taken: boolean; mine: boolean };
export type Board = {
  at: string; open: boolean; day: string; desks: BoardDesk[]; points: CallPoint[]; closed: string[];
  tickets: BoardTicket[];                       // คิวของวันนี้ที่ยังไม่จบ + ข้ามคิว + จบแล้วล่าสุด
  waiting: Record<string, number>;               // จำนวนรอแยกสาขา
  doneCount: Record<string, number>;             // จำนวนปรึกษาเสร็จแยกสาขา
};

type Raw = TicketRow & { participants: { name: string; school: string | null; extra: { grade?: string; level?: string } | null } | null };

/** ภาพรวมคิววันนี้สำหรับหน้าโต๊ะ/หน้าเรียกคิว/หน้าแอดมิน */
export async function getBoard(device?: string): Promise<Board> {
  const sb = db();
  const day = eventDate();
  const [desksRes, ticketsRes, open, points, closed] = await Promise.all([
    sb.from("queue_desks").select("key, branch, num, point, enabled, claimed_by, claimed_at"),
    fetchAll(() => sb.from("queue_tickets").select(`${COLS}, participants(name, school, extra)`).eq("event_date", day).order("created_at").order("id")),
    queueOpen(),
    getPoints(),
    getClosedBranches(),
  ]);
  const order = (b: string) => BRANCHES.findIndex((x) => x.id === b);
  type RawDesk = Omit<BoardDesk, "taken" | "mine"> & { claimed_by: string | null; claimed_at: string | null };
  const desks: BoardDesk[] = ((desksRes.data ?? []) as RawDesk[]).map(({ claimed_by, claimed_at, ...d }) => {
    void claimed_at;
    return { ...d, point: pointOfBranch(points, d.branch)?.id ?? String(d.point), taken: !!claimed_by && claimed_by !== device, mine: !!claimed_by && claimed_by === device };
  }).sort((a, b) => order(a.branch) - order(b.branch) || a.num - b.num);
  const raw = (ticketsRes.data ?? []) as unknown as Raw[];
  const waiting: Record<string, number> = {}, doneCount: Record<string, number> = {};
  for (const b of BRANCHES) { waiting[b.id] = 0; doneCount[b.id] = 0; }
  const tickets: BoardTicket[] = [];
  for (const t of raw) {
    if (t.status === "waiting") waiting[t.branch]++;
    if (t.status === "done") doneCount[t.branch]++;
    if (t.status === "cancelled") continue;
    const p = Array.isArray(t.participants) ? t.participants[0] : t.participants;
    const { participants: _p, ...rest } = t; void _p;
    tickets.push({ ...rest, code: ticketCode(t.branch, t.num), name: p?.name ?? "—", school: p?.school ?? null, grade: p?.extra?.grade ?? p?.extra?.level ?? null });
  }
  tickets.sort((a, b) => a.queued_at.localeCompare(b.queued_at));
  return { at: new Date().toISOString(), open, day, desks, points, closed, tickets: tickets.filter((t) => t.status !== "done" || (t.finished_at ?? "") > new Date(Date.now() - 3600_000).toISOString()), waiting, doneCount };
}

/** สถิติไว้ประมาณเวลารอ: เวลาปรึกษาเฉลี่ยของวันนี้แยกสาขา + จำนวนโต๊ะที่เปิดและมีรุ่นพี่ประจำเครื่อง (แคช 15 วินาที) */
export const DEFAULT_CONSULT_MIN = 10;
const etaStats = () => cached(`queue:eta:${eventDate()}`, 15_000, async () => {
  const sb = db();
  const [doneRes, deskRes] = await Promise.all([
    fetchAll(() => sb.from("queue_tickets").select("branch, started_at, finished_at").eq("event_date", eventDate()).eq("status", "done").not("started_at", "is", null).not("finished_at", "is", null).order("id")),
    sb.from("queue_desks").select("branch, enabled, claimed_by"),
  ]);
  const sum: Record<string, { n: number; min: number }> = {};
  for (const r of (doneRes.data ?? []) as { branch: string; started_at: string; finished_at: string }[]) {
    const m = (Date.parse(r.finished_at) - Date.parse(r.started_at)) / 60000;
    if (!(m >= 0.5 && m <= 60)) continue; // ตัดค่าผิดปกติ (กดเริ่ม/จบพลาด)
    (sum[r.branch] ??= { n: 0, min: 0 }).n++; sum[r.branch].min += m;
  }
  const desks: Record<string, number> = {};
  for (const d of (deskRes.data ?? []) as { branch: string; enabled: boolean; claimed_by: string | null }[]) if (d.enabled && d.claimed_by) desks[d.branch] = (desks[d.branch] ?? 0) + 1;
  return { sum, desks };
});

/**
 * ประมาณเวลารอของน้อง (นาที เป็นช่วง): (คิวก่อนหน้า + 1) × เวลาปรึกษาเฉลี่ย ÷ จำนวนโต๊ะที่เปิดอยู่
 * เวลาเฉลี่ยใช้ค่าจริงของวันนี้ ถ้ามีคิวที่จบแล้วน้อยกว่า 3 คิวใช้ค่าเริ่มต้น 10 นาที · ไม่มีโต๊ะที่มีรุ่นพี่ประจำ = ไม่ประมาณ
 */
export function estimateWait(ahead: number, branch: string, s: { sum: Record<string, { n: number; min: number }>; desks: Record<string, number> }): { low: number; high: number } | null {
  const desks = s.desks[branch] ?? 0;
  if (desks <= 0) return null;
  const st = s.sum[branch];
  const avg = st && st.n >= 3 ? Math.min(Math.max(st.min / st.n, 3), 30) : DEFAULT_CONSULT_MIN;
  const est = ((ahead + 1) * avg) / desks;
  const high = Math.max(5, Math.ceil((est * 1.4) / 5) * 5);
  const low = Math.floor((est * 0.7) / 5) * 5;
  return { low: Math.min(low, high - 5), high };
}

/** ข้อมูลคิวของผู้เข้าร่วมคนหนึ่งสำหรับหน้า /my */
export type MyQueue = {
  enabled: boolean;
  ticket: { id: string; code: string; branch: string; status: QStatus; deskNum: number | null; ahead: number; eta: { low: number; high: number } | null; voided: boolean } | null;
  waiting: Record<string, number>;
  closed: string[];
};
export async function getMyQueue(participantId: string): Promise<MyQueue> {
  const sb = db();
  const day = eventDate();
  const [open, mineRes, waits, closed] = await Promise.all([
    queueOpen(),
    sb.from("queue_tickets").select(`${COLS}`).eq("participant_id", participantId).eq("event_date", day).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    waitingRows(),
    getClosedBranches(),
  ]);
  const waiting: Record<string, number> = {};
  for (const b of BRANCHES) waiting[b.id] = 0;
  for (const w of waits) waiting[w.branch] = (waiting[w.branch] ?? 0) + 1;
  const t = mineRes.data as TicketRow | null;
  if (!t) return { enabled: open, ticket: null, waiting, closed };
  let deskNum: number | null = null;
  if (t.desk_key) { const m = t.desk_key.match(/-(\d+)$/); deskNum = m ? Number(m[1]) : null; }
  const ahead = t.status === "waiting" ? waits.filter((w) => w.branch === t.branch && w.queued_at < t.queued_at).length : 0;
  const eta = t.status === "waiting" ? estimateWait(ahead, t.branch, await etaStats()) : null;
  return { enabled: open, ticket: { id: t.id, code: ticketCode(t.branch, t.num), branch: t.branch, status: t.status, deskNum, ahead, eta, voided: t.status === "cancelled" && !!t.called_at }, waiting, closed };
}
