import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminParticipantSchema, toRow } from "@/lib/participant-admin";

/** แอดมินแก้ไขข้อมูลผู้เข้าร่วม */
export async function PATCH(req: Request, ctx: RouteContext<"/api/participants/[id]">) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const parsed = adminParticipantSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง" }, { status: 400 });

  const sb = db();
  const { data: cur } = await sb.from("participants").select("id, extra").eq("id", id).maybeSingle();
  if (!cur) return NextResponse.json({ error: "ไม่พบผู้เข้าร่วม" }, { status: 404 });

  const row = toRow(parsed.data, (cur.extra ?? {}) as Record<string, unknown>);
  if (row.email_key) {
    const { data: dup } = await sb.from("participants").select("id").eq("email_key", row.email_key).neq("id", id).limit(1);
    if (dup && dup.length > 0) return NextResponse.json({ error: "อีเมลนี้ถูกใช้โดยผู้เข้าร่วมคนอื่นแล้ว" }, { status: 409 });
  }
  const { error } = await sb.from("participants").update(row).eq("id", id);
  if (error) return NextResponse.json({ error: error.code === "23505" ? "อีเมลนี้ถูกใช้แล้ว" : "บันทึกไม่สำเร็จ" }, { status: error.code === "23505" ? 409 : 500 });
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
