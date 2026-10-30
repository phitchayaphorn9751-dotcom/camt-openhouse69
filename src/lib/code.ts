import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // ตัดตัวที่สับสน 0/O 1/I
const PREFIX = "NXT-";
const LEGACY_PREFIXES = ["OH69-"]; // รหัสรุ่นเก่ายังใช้ได้
const ALL_PREFIXES = [PREFIX, ...LEGACY_PREFIXES];
const hasPrefix = (code: string) => ALL_PREFIXES.some((p) => code.startsWith(p));

/** แปลงสิ่งที่พิมพ์/ยิงเข้ามาเป็นรหัสที่เป็นไปได้ เช่น "ab12cd" → ["NXT-AB12CD", "OH69-AB12CD"] */
export function codeCandidates(input: string): string[] {
  const bare = input.replace(/\s+/g, "").toUpperCase();
  for (const p of ALL_PREFIXES) {
    const noDash = p.replace("-", "");
    if (bare.startsWith(noDash) && /^[A-Z0-9]{6}$/.test(bare.slice(noDash.length).replace(/^-/, ""))) {
      return ALL_PREFIXES.map((x) => x + bare.slice(noDash.length).replace(/^-/, ""));
    }
  }
  if (/^[A-Z0-9]{6}$/.test(bare)) return ALL_PREFIXES.map((x) => x + bare);
  return [bare];
}

function secret() {
  const s = process.env.CODE_SECRET;
  if (!s) throw new Error("CODE_SECRET is not set");
  return s;
}

export function generateCode(): string {
  let out = "";
  for (let i = 0; i < 6; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return PREFIX + out;
}

export function signCode(code: string): string {
  return createHmac("sha256", secret()).update(code).digest("base64url").slice(0, 8);
}

/** เนื้อหาที่ใส่ใน QR: รหัส + ลายเซ็น */
export function qrPayload(code: string): string {
  return `${code}.${signCode(code)}`;
}

/** ตรวจเนื้อหาจาก QR คืนค่า code ถ้าลายเซ็นถูกต้อง */
export function verifyPayload(payload: string): string | null {
  const [code, sig] = payload.trim().split(".");
  if (!code || !sig || !hasPrefix(code)) return null;
  const expected = Buffer.from(signCode(code));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return code;
}

/** QR รับคิวหน้างาน (ติดที่โต๊ะแต่ละสาขา): โทเค็น = สาขา + ลายเซ็น เช่น "SE.k3j9aB2x" ใช้เป็นส่วนท้ายของลิงก์ /q/<โทเค็น> */
export function queueToken(branch: string): string {
  return `${branch}.${signCode(`NXQ-${branch}`)}`;
}

/** ตรวจโทเค็นรับคิว คืนรหัสสาขาถ้าลายเซ็นถูกต้อง */
export function verifyQueueToken(token: string): string | null {
  const [branch, sig] = token.trim().split(".");
  if (!branch || !sig) return null;
  const expected = Buffer.from(signCode(`NXQ-${branch}`));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return branch;
}
