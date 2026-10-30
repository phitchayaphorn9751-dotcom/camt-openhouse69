import { NextResponse } from "next/server";
import { checkPin, clearSession, setSession } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const role = typeof body?.pin === "string" ? await checkPin(body.pin) : null;
  if (!role) return NextResponse.json({ error: "รหัสไม่ถูกต้อง" }, { status: 401 });
  await setSession(role);
  return NextResponse.json({ role });
}

export async function DELETE() {
  await clearSession();
  return NextResponse.json({ ok: true });
}
