import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { queueToken } from "@/lib/code";
import { BRANCH_IDS } from "@/lib/queue";

export const dynamic = "force-dynamic";

/** โทเค็น QR รับคิวของแต่ละสาขา (แอดมินนำไปสร้าง QR พิมพ์ติดโต๊ะ) */
export async function GET() {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(BRANCH_IDS.map((b) => ({ branch: b, token: queueToken(b) })));
}
