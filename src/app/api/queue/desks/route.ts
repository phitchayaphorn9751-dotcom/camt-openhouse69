import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { BRANCH_IDS, bustPoints, bustQueueOpen, releaseDesk, setBranchOpen } from "@/lib/queue";

/** แอดมินตั้งค่าโต๊ะ (จุดเรียกคิว A/B, เปิด/ปิดโต๊ะ) และเปิด/ปิดระบบคิวทั้งหมด */
export async function PATCH(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = z.union([
    z.object({ points: z.array(z.object({ id: z.string().regex(/^[\w-]{1,12}$/), name: z.string().trim().min(1).max(30), branches: z.array(z.string()) })).min(1).max(8) }),
    z.object({ branch: z.string().max(10), open: z.boolean() }),
    z.object({ release: z.literal(true), key: z.string().max(20) }),
    z.object({ key: z.string().max(20), point: z.string().max(12).optional(), enabled: z.boolean().optional() }),
    z.object({ queueOpen: z.boolean() }),
  ]).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "คำขอไม่ถูกต้อง" }, { status: 400 });
  const sb = db();
  if ("branch" in body.data) {
    if (!BRANCH_IDS.includes(body.data.branch)) return NextResponse.json({ error: "สาขาไม่ถูกต้อง" }, { status: 400 });
    return (await setBranchOpen(body.data.branch, body.data.open)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
  }
  if ("points" in body.data) {
    const pts = body.data.points;
    const seenId = new Set<string>(); const seenBranch = new Set<string>();
    for (const p of pts) {
      if (seenId.has(p.id)) return NextResponse.json({ error: "รหัสจุดซ้ำกัน" }, { status: 400 });
      seenId.add(p.id);
      for (const b of p.branches) {
        if (!BRANCH_IDS.includes(b)) return NextResponse.json({ error: "สาขาไม่ถูกต้อง" }, { status: 400 });
        if (seenBranch.has(b)) return NextResponse.json({ error: `สาขา ${b} อยู่ในหลายจุด (สาขาหนึ่งอยู่ได้จุดเดียว)` }, { status: 400 });
        seenBranch.add(b);
      }
    }
    const missing = BRANCH_IDS.filter((b) => !seenBranch.has(b));
    if (missing.length) return NextResponse.json({ error: `สาขา ${missing.join(", ")} ยังไม่ได้อยู่ในจุดเรียกคิวใด คำขอของสาขานี้จะไม่มีใครเห็น` }, { status: 400 });
    const { error } = await sb.from("settings").upsert({ key: "queue_points", value: pts });
    bustPoints();
    return error ? NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 }) : NextResponse.json({ ok: true });
  }
  if ("queueOpen" in body.data) {
    const { error } = await sb.from("settings").upsert({ key: "queue_open", value: body.data.queueOpen });
    bustQueueOpen();
    return error ? NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 }) : NextResponse.json({ ok: true });
  }
  if ("release" in body.data) { await releaseDesk(body.data.key); return NextResponse.json({ ok: true }); }
  const { key, point, enabled } = body.data;
  if (enabled === false) {
    const { data: busy } = await sb.from("queue_tickets").select("id").eq("desk_key", key).in("status", ["requested", "called", "serving"]).limit(1);
    if (busy && busy.length) return NextResponse.json({ error: "ยังมีคิวค้างอยู่ที่โต๊ะนี้ ปิดโต๊ะไม่ได้" }, { status: 409 });
  }
  const patch: Record<string, unknown> = {};
  if (point) patch.point = point;
  if (enabled !== undefined) patch.enabled = enabled;
  if (!Object.keys(patch).length) return NextResponse.json({ error: "ไม่มีข้อมูลที่จะแก้" }, { status: 400 });
  const { error } = await sb.from("queue_desks").update(patch).eq("key", key);
  return error ? NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 }) : NextResponse.json({ ok: true });
}
