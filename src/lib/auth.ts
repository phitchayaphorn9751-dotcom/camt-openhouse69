import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";

export type Role = "staff" | "admin" | "advisor" | "caller" | "prize";

/** หน้าแรกของแต่ละ role หลังเข้าสู่ระบบ */
export const homeOf = (r: Role) => (r === "admin" ? "/admin" : r === "advisor" ? "/queue/desk" : r === "caller" ? "/queue/call" : r === "prize" ? "/prize" : "/scan");
const COOKIE = "oh_session";
const MAX_AGE = 60 * 60 * 14; // 14 ชั่วโมง ครอบคลุมทั้งวันงาน

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return s;
}

const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

const safeEq = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
const sha = (v: string) => createHash("sha256").update(v).digest("hex");

/**
 * ตรวจ PIN: ใช้ค่าที่ตั้งในฐานข้อมูล (settings.pins เก็บเป็นแฮช SHA-256 หรือรหัสตรงๆ ก็ได้) ก่อน
 * และยังรับ PIN จาก env (ADMIN_PIN/STAFF_PIN/CALLER_PIN/ADVISOR_PIN) เป็นทางสำรอง เพื่อแอดมินไม่ถูกล็อกออก
 */
export async function checkPin(pin: string): Promise<Role | null> {
  const roles: Role[] = ["admin", "staff", "caller", "advisor", "prize"];
  const env: Record<Role, string | undefined> = {
    admin: process.env.ADMIN_PIN, staff: process.env.STAFF_PIN, caller: process.env.CALLER_PIN, advisor: process.env.ADVISOR_PIN, prize: process.env.PRIZE_PIN,
  };
  let stored: Partial<Record<Role, string>> = {};
  try {
    const { data } = await db().from("settings").select("value").eq("key", "pins").maybeSingle();
    if (data?.value && typeof data.value === "object") stored = data.value as typeof stored;
  } catch { /* ใช้ env อย่างเดียว */ }
  const h = sha(pin);
  for (const r of roles) {
    const hash = stored[r];
    if (typeof hash === "string" && hash) {
      // ค่าที่เก็บเป็นแฮช SHA-256 (64 ตัวฐานสิบหก) เทียบแบบแฮช · ค่าอื่นถือเป็นรหัสตัวอักษรตรงๆ (ดูในตารางได้)
      if (/^[0-9a-f]{64}$/i.test(hash) ? safeEq(hash.toLowerCase(), h) : safeEq(hash, pin)) return r;
    }
    if (env[r] && safeEq(env[r]!, pin)) return r;
  }
  return null;
}

export async function setSession(role: Role) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const body = `${role}.${exp}`;
  (await cookies()).set(COOKIE, `${body}.${sign(body)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: MAX_AGE,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function getRole(): Promise<Role | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [role, exp, sig] = raw.split(".");
  if (!role || !exp || !sig) return null;
  const a = Buffer.from(sign(`${role}.${exp}`)), b = Buffer.from(sig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return role === "admin" || role === "staff" || role === "advisor" || role === "caller" || role === "prize" ? role : null;
}

/** staff หรือ admin ผ่านทั้งคู่ (advisor/caller/prize ไม่ผ่าน) */
export async function requireRole(min: "staff" | "admin"): Promise<Role | null> {
  const r = await getRole();
  if (!r || r === "advisor" || r === "caller" || r === "prize") return null;
  if (min === "admin" && r !== "admin") return null;
  return r;
}

/** อนุญาตเฉพาะ role ที่ระบุ (admin ผ่านเสมอ) */
export async function requireAny(...roles: Role[]): Promise<Role | null> {
  const r = await getRole();
  if (!r) return null;
  return r === "admin" || roles.includes(r) ? r : null;
}
