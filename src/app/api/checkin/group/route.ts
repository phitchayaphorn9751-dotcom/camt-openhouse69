import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { groupCheckedMap } from "@/lib/group-checkin";

export const dynamic = "force-dynamic";

/** สถานะเช็คอินของกลุ่มสำหรับรายชื่อที่ค้นหา (?scope=<group id>&ids=a,b,c) → { checked: { id: เวลาเช็คอิน } } */
export async function GET(req: Request) {
  if (!(await requireRole("staff"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sp = new URL(req.url).searchParams;
  const scope = sp.get("scope") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(scope)) return NextResponse.json({ checked: {} });
  const ids = (sp.get("ids") ?? "").split(",").filter((x) => /^[0-9a-f-]{36}$/i.test(x));
  return NextResponse.json({ checked: await groupCheckedMap(scope, ids) }, { headers: { "Cache-Control": "no-store" } });
}
