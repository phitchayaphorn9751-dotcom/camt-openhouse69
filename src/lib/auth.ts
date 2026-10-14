import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export type Role = "staff" | "admin";
const COOKIE = "oh_session";
const MAX_AGE = 60 * 60 * 14; // 14 ชั่วโมง ครอบคลุมทั้งวันงาน

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return s;
}

const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

export function checkPin(pin: string): Role | null {
  const eq = (a?: string) => {
    if (!a) return false;
    const x = Buffer.from(a), y = Buffer.from(pin);
    return x.length === y.length && timingSafeEqual(x, y);
  };
  if (eq(process.env.ADMIN_PIN)) return "admin";
  if (eq(process.env.STAFF_PIN)) return "staff";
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
  return role === "admin" || role === "staff" ? role : null;
}

/** staff หรือ admin ผ่านทั้งคู่ */
export async function requireRole(min: Role): Promise<Role | null> {
  const r = await getRole();
  if (!r) return null;
  if (min === "admin" && r !== "admin") return null;
  return r;
}
