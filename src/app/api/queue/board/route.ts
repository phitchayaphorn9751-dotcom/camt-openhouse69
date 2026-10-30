import { NextResponse } from "next/server";
import { requireAny } from "@/lib/auth";
import { getBoard } from "@/lib/queue";

export const dynamic = "force-dynamic";

/** ภาพรวมคิววันนี้ (หน้าโต๊ะ/หน้าเรียกคิว/แอดมิน) */
export async function GET(req: Request) {
  if (!(await requireAny("caller", "advisor"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const device = new URL(req.url).searchParams.get("device") ?? undefined;
  return NextResponse.json(await getBoard(device && /^[\w-]{8,64}$/.test(device) ? device : undefined), { headers: { "Cache-Control": "no-store" } });
}
