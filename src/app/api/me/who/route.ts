import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { peopleOf, WHO_COOKIE } from "@/lib/people";
import { authClient } from "@/lib/supabase-server";

/** สลับคนที่กำลังดูบัตร (อีเมลเดียวที่มีหลายคน) — เลือกได้เฉพาะคนที่ใช้อีเมลของบัญชีที่ล็อกอินอยู่ */
export async function POST(req: Request) {
  const { data } = await (await authClient()).auth.getClaims();
  const email = data?.claims?.email;
  if (typeof email !== "string" || !email) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const parsed = z.object({ id: z.string().uuid() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const { people } = await peopleOf(email);
  if (!people.some((p) => p.id === parsed.data.id)) return NextResponse.json({ error: "ไม่พบผู้เข้าร่วม" }, { status: 404 });
  (await cookies()).set(WHO_COOKIE, parsed.data.id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return NextResponse.json({ ok: true });
}
