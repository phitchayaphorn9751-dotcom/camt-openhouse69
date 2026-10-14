import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function PUT(req: Request) {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (typeof body.walkinOpen !== "boolean") return NextResponse.json({ error: "bad request" }, { status: 400 });
  const { error } = await db().from("settings").upsert({ key: "walkin_open", value: body.walkinOpen });
  if (error) return NextResponse.json({ error: "save failed" }, { status: 500 });
  return NextResponse.json({ walkinOpen: body.walkinOpen });
}
