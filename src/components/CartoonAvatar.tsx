import { AVATARS } from "@/lib/avatars";

const COLORS = [
  { a: "#9a7bff", b: "#6a45e8" }, // ม่วง
  { a: "#5bb8ff", b: "#2b8cff" }, // ฟ้า
  { a: "#ffa24d", b: "#f26b1d" }, // ส้ม
  { a: "#4ade9f", b: "#12a56b" }, // เขียว
  { a: "#ff8ac0", b: "#e0488c" }, // ชมพู
  { a: "#ffd45a", b: "#f0a50f" }, // ทอง
];

const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };

/** ตัวการ์ตูนประจำตัว: สุ่มจากรหัสผู้เข้าร่วม (ได้ตัวเดิมทุกครั้ง) 4 แบบ × 6 สี — แมว หมี กระต่าย หุ่นยนต์ */
export default function CartoonAvatar({ seed, size = 96 }: { seed: string; size?: number }) {
  const h = hash(seed);
  if (AVATARS.length > 0) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={AVATARS[h % AVATARS.length]} alt="ตัวละครของฉัน" width={size} height={size} className="shrink-0 object-contain" style={{ width: size, height: size }} />;
  }
  const kind = h % 4;
  const c = COLORS[(h >> 3) % COLORS.length];
  const id = `av${h}`;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="ตัวการ์ตูนของฉัน" className="shrink-0 drop-shadow-[0_8px_18px_rgba(106,69,232,.35)]">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c.a} /><stop offset="1" stopColor={c.b} /></linearGradient>
        <radialGradient id={`${id}g`} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor={c.a} stopOpacity=".45" /><stop offset="1" stopColor={c.a} stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="60" cy="62" r="58" fill={`url(#${id}g)`} />
      <ellipse cx="60" cy="108" rx="30" ry="5" fill="#000" opacity=".22" />
      {/* หู/เสาอากาศ */}
      {kind === 0 && <><path d="M26 54 L30 20 L56 38 Z" fill={`url(#${id}b)`} /><path d="M94 54 L90 20 L64 38 Z" fill={`url(#${id}b)`} /><path d="M33 44 L35 29 L47 38 Z" fill="#ffc2dc" /><path d="M87 44 L85 29 L73 38 Z" fill="#ffc2dc" /></>}
      {kind === 1 && <><circle cx="30" cy="34" r="15" fill={`url(#${id}b)`} /><circle cx="90" cy="34" r="15" fill={`url(#${id}b)`} /><circle cx="30" cy="34" r="8" fill="#ffc2dc" /><circle cx="90" cy="34" r="8" fill="#ffc2dc" /></>}
      {kind === 2 && <><ellipse cx="42" cy="26" rx="11" ry="26" fill={`url(#${id}b)`} /><ellipse cx="78" cy="26" rx="11" ry="26" fill={`url(#${id}b)`} /><ellipse cx="42" cy="28" rx="5" ry="17" fill="#ffc2dc" /><ellipse cx="78" cy="28" rx="5" ry="17" fill="#ffc2dc" /></>}
      {kind === 3 && <><rect x="58" y="12" width="4" height="22" rx="2" fill={c.b} /><circle cx="60" cy="12" r="7" fill="#fff" stroke={c.b} strokeWidth="3" /><rect x="14" y="58" width="10" height="22" rx="5" fill={c.b} /><rect x="96" y="58" width="10" height="22" rx="5" fill={c.b} /></>}
      {/* หัว */}
      <circle cx="60" cy="68" r="44" fill={`url(#${id}b)`} />
      <ellipse cx="44" cy="48" rx="14" ry="8" fill="#fff" opacity=".22" transform="rotate(-25 44 48)" />
      {/* หน้า */}
      <circle cx="40" cy="78" r="7" fill="#ff7aa8" opacity=".55" />
      <circle cx="80" cy="78" r="7" fill="#ff7aa8" opacity=".55" />
      <ellipse cx="45" cy="68" rx="6.5" ry="8.5" fill="#1b1340" /><ellipse cx="75" cy="68" rx="6.5" ry="8.5" fill="#1b1340" />
      <circle cx="47.5" cy="64.5" r="2.6" fill="#fff" /><circle cx="77.5" cy="64.5" r="2.6" fill="#fff" />
      <path d="M52 82 Q60 91 68 82" stroke="#1b1340" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {kind === 0 && <><path d="M30 76 L16 74 M30 81 L16 85 M90 76 L104 74 M90 81 L104 85" stroke="#1b1340" strokeWidth="2" strokeLinecap="round" opacity=".5" /></>}
      {/* ประกายดาว */}
      <path d="M100 18 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#ffe27a" />
    </svg>
  );
}
