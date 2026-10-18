import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminParticipantSchema, toRow } from "@/lib/participant-admin";

/** แอดมินแก้ไขข้อมูลผู้เข้าร่วม (ยกเว้นอีเมล) */
export async function PATCH(req: Request, ctx: RouteContext<"/api/participants/[id]">) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const parsed = adminParticipantSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง" }, { status: 400 });

  const sb = db();
  const { data: cur } = await sb.from("participants").select("id, extra").eq("id", id).maybeSingle();
  if (!cur) return NextResponse.json({ error: "ไม่พบผู้เข้าร่วม" }, { status: 404 });

  // อีเมลแก้ไขไม่ได้ (ใช้จับคู่กับบัญชี Google ที่ล็อกอิน) จึงไม่เขียนทับ แม้ client จะส่งมา
  const patch: Record<string, unknown> = { ...toRow(parsed.data, (cur.extra ?? {}) as Record<string, unknown>) };
  delete patch.email;
  delete patch.email_key;
  const { error } = await sb.from("participants").update(patch).eq("id", id);
  if (error) return NextResponse.json({ error: "บันทึกไม่สำเร็จ" }, { status: 500 });
  return NextResponse.json({ ok: true });
}

/** แอดมินลบผู้เข้าร่วม (ข้อมูลเช็คอินของคนนั้นถูกลบตามด้วย) */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/participants/[id]">) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const { data, error } = await db().from("participants").delete().eq("id", id).select("id");
  if (error) return NextResponse.json({ error: "ลบไม่สำเร็จ" }, { status: 500 });
  if (!data || data.length === 0) return NextResponse.json({ error: "ไม่พบผู้เข้าร่วม" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
