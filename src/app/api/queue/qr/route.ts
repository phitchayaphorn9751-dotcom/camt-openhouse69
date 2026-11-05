import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { queueToken } from "@/lib/code";

export const dynamic = "force-dynamic";

/** โทเค็นของ QR รับคิวใบเดียว (แอดมินนำไปสร้าง QR พิมพ์ติดหน้างาน) */
export async function GET() {
  if (!(await requireRole("admin"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ token: queueToken() });
}
